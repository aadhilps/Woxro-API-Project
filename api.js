import { formatIsoDate } from "./utils.js";

function buildMockWeather() {
  const now = new Date();
  const baseHour = now.getHours();
  const dayPrefix = formatIsoDate(now);
  const temps = [31, 30, 29, 28, 28, 27, 27, 26, 26, 27, 28, 30];
  const codes = [2, 2, 3, 61, 61, 1, 0, 0, 1, 2, 2, 1];

  const hourlyTimes = temps.map((_, idx) => {
    const d = new Date(now);
    d.setHours(baseHour + idx, 0, 0, 0);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}T${hh}:00`;
  });

  return {
    ok: true,
    tempC: 32,
    feelsLikeC: 35.4,
    weatherCode: 5,
    isDay: baseHour >= 6 && baseHour < 18 ? 1 : 0,
    windKmh: 14.6,
    humidity: 74,
    visibilityM: 10000,
    pressureHpa: 1012,
    sunrise: `${dayPrefix}T06:42`,
    sunset: `${dayPrefix}T18:18`,
    hourlyTimes,
    hourlyTemps: temps,
    hourlyCodes: codes,
  };
}

const sessionStats = { calls: 0, windowStart: Date.now() };
const inflight = new Map();

function trackAndWarn(label) {
  const now = Date.now();
  if (now - sessionStats.windowStart > 60_000) {
    sessionStats.calls = 0;
    sessionStats.windowStart = now;
  }
  sessionStats.calls += 1;
  if (sessionStats.calls === 25 || sessionStats.calls % 50 === 0) {
    console.warn(
      `[weatherly] ${sessionStats.calls} API calls in 60s (last: ${label}). Check caching/debounce.`
    );
  }
}

async function dedupedFetch(key, label, fn) {
  if (inflight.has(key)) return inflight.get(key);
  trackAndWarn(label);
  const promise = fn().finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return promise;
}

const MOCK_MODE = false; // flip to false when ready for live Open-Meteo calls
const ARCHIVE_RETRY_DELAY_MS = 500;

const MOCK_LOCATION = {
  name: "Kochi",
  label: "Kochi, Kerala, India",
  admin1: "Kerala",
  country: "India",
  countryCode: "IN",
  latitude: 9.9312,
  longitude: 76.2673,
};

const MOCK_AIR_QUALITY = {
  ok: true,
  usAqi: 22,
  pm25: 18.4,
  uvIndex: 1.2,
  pm10: 34.2,
  o3: 68,
  no2: 22.5,
  so2: 6.1,
  co: 310,
};

function buildMockHistory10Days() {
  const specs = [
    { code: 1, maxC: 32, minC: 24, feelsLikeMaxC: 36, precipMm: 0.0, windMaxKmh: 15, sunrise: "2026-12-19T06:36", sunset: "2026-12-19T18:19" },
    { code: 2, maxC: 31, minC: 24, feelsLikeMaxC: 35, precipMm: 0.4, windMaxKmh: 17, sunrise: "2026-12-20T06:37", sunset: "2026-12-20T18:19" },
    { code: 61, maxC: 29, minC: 23, feelsLikeMaxC: 33, precipMm: 8.6, windMaxKmh: 22, sunrise: "2026-12-21T06:37", sunset: "2026-12-21T18:20" },
    { code: 3, maxC: 30, minC: 23, feelsLikeMaxC: 34, precipMm: 1.2, windMaxKmh: 16, sunrise: "2026-12-22T06:38", sunset: "2026-12-22T18:20" },
    { code: 2, maxC: 32, minC: 24, feelsLikeMaxC: 36, precipMm: 0.0, windMaxKmh: 13, sunrise: "2026-12-23T06:38", sunset: "2026-12-23T18:21" },
    { code: 80, maxC: 28, minC: 23, feelsLikeMaxC: 32, precipMm: 14.2, windMaxKmh: 25, sunrise: "2026-12-24T06:39", sunset: "2026-12-24T18:21" },
    { code: 1, maxC: 31, minC: 24, feelsLikeMaxC: 35, precipMm: 0.0, windMaxKmh: 14, sunrise: "2026-12-25T06:39", sunset: "2026-12-25T18:22" },
    { code: 2, maxC: 32, minC: 25, feelsLikeMaxC: 37, precipMm: 0.2, windMaxKmh: 15, sunrise: "2026-12-26T06:40", sunset: "2026-12-26T18:22" },
    { code: 3, maxC: 30, minC: 24, feelsLikeMaxC: 34, precipMm: 2.1, windMaxKmh: 18, sunrise: "2026-12-27T06:40", sunset: "2026-12-27T18:23" },
    { code: 2, maxC: 31, minC: 24, feelsLikeMaxC: 35, precipMm: 0.0, windMaxKmh: 16, sunrise: "2026-12-28T06:41", sunset: "2026-12-28T18:23" },
  ];

  const baseEnd = new Date();
  baseEnd.setDate(baseEnd.getDate() - 1);

  const days = specs.map((item, idx) => {
    const d = new Date(baseEnd);
    d.setDate(baseEnd.getDate() - (specs.length - 1 - idx));
    return { date: formatIsoDate(d), ...item };
  });

  return { ok: true, days };
}

function mapDailyPayload(daily) {
  const times = daily?.time ?? [];
  return times.map((dateStr, i) => ({
    date: dateStr,
    maxC: daily.temperature_2m_max?.[i] ?? null,
    minC: daily.temperature_2m_min?.[i] ?? null,
    feelsLikeMaxC: daily.apparent_temperature_max?.[i] ?? null,
    precipMm: daily.precipitation_sum?.[i] ?? null,
    windMaxKmh: daily.wind_speed_10m_max?.[i] ?? null,
    sunrise: daily.sunrise?.[i] ?? null,
    sunset: daily.sunset?.[i] ?? null,
    code: daily.weather_code?.[i] ?? null,
  }));
}

export async function searchLocations(query, { count = 6, signal } = {}) {
  const trimmed = query.trim();
  if (!trimmed) {
    return { ok: true, candidates: [] };
  }

  if (MOCK_MODE) {
    return {
      ok: true,
      candidates: [{ ...MOCK_LOCATION, name: trimmed, label: `${trimmed}, Kerala, IN` }],
    };
  }

  const [cityPart, hintPart] = trimmed.split(",").map((s) => s.trim().toLowerCase());
  const searchTerm = cityPart || trimmed;
  const params = new URLSearchParams({
    name: searchTerm,
    count: String(count),
    language: "en",
    format: "json",
  });
  const url = `https://geocoding-api.open-meteo.com/v1/search?${params}`;

  const runSearch = async () => {
    try {
      const response = await fetch(url, { signal });
      if (!response.ok) {
        throw new Error(`Geocoding failed (${response.status})`);
      }

      const payload = await response.json();
      const rawResults = payload.results ?? [];

      const candidates = rawResults.map((match) => ({
        name: match.name,
        admin1: match.admin1 ?? "",
        country: match.country ?? "",
        countryCode: match.country_code ?? "",
        label: [match.name, match.admin1, match.country_code].filter(Boolean).join(", "),
        latitude: match.latitude,
        longitude: match.longitude,
      }));

      if (hintPart) {
        candidates.sort((a, b) => {
          const aMatch =
            a.country.toLowerCase().includes(hintPart) ||
            a.countryCode.toLowerCase() === hintPart ||
            a.admin1.toLowerCase().includes(hintPart)
              ? 0
              : 1;
          const bMatch =
            b.country.toLowerCase().includes(hintPart) ||
            b.countryCode.toLowerCase() === hintPart ||
            b.admin1.toLowerCase().includes(hintPart)
              ? 0
              : 1;
          return aMatch - bMatch;
        });
      }

      return { ok: true, candidates };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return { ok: false, aborted: true, error: "Request cancelled" };
      }
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  };

  if (signal) return runSearch();
  return dedupedFetch(`geo:${searchTerm.toLowerCase()}:${count}`, "searchLocations", runSearch);
}

export async function getWeather(lat, lon) {
  if (MOCK_MODE) {
    return buildMockWeather();
  }

  const key = `weather:${Number(lat).toFixed(4)},${Number(lon).toFixed(4)}`;
  return dedupedFetch(key, "getWeather", async () => {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      current:
        "is_day,temperature_2m,apparent_temperature,wind_speed_10m,relative_humidity_2m,weather_code,surface_pressure,visibility",
      daily: "sunrise,sunset",
      hourly: "temperature_2m,weather_code,visibility",
      forecast_days: "2",
      timezone: "auto",
    });

    try {
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
      if (!response.ok) {
        throw new Error(`Weather API failed (${response.status})`);
      }

      const payload = await response.json();
      const current = payload.current ?? {};
      const hourly = payload.hourly ?? {};
      const curPrefix = typeof current.time === "string" ? current.time.slice(0, 13) : "";
      const visIdx = curPrefix
        ? (hourly.time ?? []).findIndex((t) => typeof t === "string" && t.startsWith(curPrefix))
        : -1;
      const visibilityM =
        current.visibility ?? (visIdx >= 0 ? hourly.visibility?.[visIdx] ?? null : null);

      return {
        ok: true,
        isDay: current.is_day ?? 1,
        tempC: current.temperature_2m ?? null,
        feelsLikeC: current.apparent_temperature ?? null,
        windKmh: current.wind_speed_10m ?? null,
        humidity: current.relative_humidity_2m ?? null,
        weatherCode: current.weather_code ?? null,
        hourlyTimes: hourly.time ?? [],
        hourlyTemps: hourly.temperature_2m ?? [],
        hourlyCodes: hourly.weather_code ?? [],
        visibilityM,
        pressureHpa: current.surface_pressure ?? null,
        sunrise: payload.daily?.sunrise?.[0] ?? null,
        sunset: payload.daily?.sunset?.[0] ?? null,
      };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  });
}

export async function getAirQuality(lat, lon) {
  if (MOCK_MODE) {
    return structuredClone(MOCK_AIR_QUALITY);
  }

  const key = `aqi:${Number(lat).toFixed(4)},${Number(lon).toFixed(4)}`;
  return dedupedFetch(key, "getAirQuality", async () => {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      current:
        "us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,uv_index",
      timezone: "auto",
    });

    try {
      const response = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${params}`);
      if (!response.ok) {
        throw new Error(`Air Quality API failed (${response.status})`);
      }

      const payload = await response.json();
      const current = payload.current ?? {};

      return {
        ok: true,
        usAqi: current.us_aqi ?? null,
        pm25: current.pm2_5 ?? null,
        pm10: current.pm10 ?? null,
        o3: current.ozone ?? null,
        no2: current.nitrogen_dioxide ?? null,
        so2: current.sulphur_dioxide ?? null,
        co: current.carbon_monoxide ?? null,
        uvIndex: current.uv_index ?? null,
      };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  });
}

export async function getPast10Days(lat, lon) {
  if (MOCK_MODE) {
    return buildMockHistory10Days();
  }

  const key = `history:${Number(lat).toFixed(4)},${Number(lon).toFixed(4)}`;
  return dedupedFetch(key, "getPast10Days", async () => {
    const end = new Date();
    end.setDate(end.getDate() - 1);
    const start = new Date(end);
    start.setDate(end.getDate() - 9);

    const dailyFields = [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "apparent_temperature_max",
      "precipitation_sum",
      "wind_speed_10m_max",
      "sunrise",
      "sunset",
    ].join(",");

    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      start_date: formatIsoDate(start),
      end_date: formatIsoDate(end),
      daily: dailyFields,
      timezone: "auto",
    });

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(`https://archive-api.open-meteo.com/v1/archive?${params}`);
        if (response.ok) {
          const payload = await response.json();
          return { ok: true, days: mapDailyPayload(payload.daily) };
        }
        if (response.status !== 502 && response.status !== 429) {
          throw new Error(`Archive API failed (${response.status})`);
        }
      } catch (error) {
        if (attempt === 1) break;
      }
      await new Promise((resolve) => setTimeout(resolve, ARCHIVE_RETRY_DELAY_MS));
    }

    try {
      const fallbackParams = new URLSearchParams({
        latitude: String(lat),
        longitude: String(lon),
        daily: dailyFields,
        past_days: "10",
        forecast_days: "1",
        timezone: "auto",
      });
      const fallbackRes = await fetch(`https://api.open-meteo.com/v1/forecast?${fallbackParams}`);
      if (!fallbackRes.ok) {
        throw new Error(`Archive fallback failed (${fallbackRes.status})`);
      }
      const payload = await fallbackRes.json();
      const daily = payload.daily ?? {};
      const days = mapDailyPayload(daily).slice(0, -1);
      return { ok: true, days };
    } catch (error) {
      return { ok: false, days: [], error: error instanceof Error ? error.message : String(error) };
    }
  });
}