import { describeWeatherCode, getAqiMeta, getEffectType, getHeroWeatherIcon } from "./utils.js";

const AQI_LEVELS_GUIDE = [
  {
    range: "0 – 50",
    label: "Good",
    borderLeft: "border-l-emerald-500",
    rangeColor: "text-emerald-600/70",
    desc: "Clean, satisfactory air with little or no health risk.",
    check: (v) => v <= 50,
  },
  {
    range: "51 – 100",
    label: "Moderate",
    borderLeft: "border-l-amber-400",
    rangeColor: "text-amber-500/80",
    desc: "Acceptable for most people; sensitive individuals may feel mild effects.",
    check: (v) => v >= 51 && v <= 100,
  },
  {
    range: "101 – 150",
    label: "Unhealthy (Sensitive)",
    borderLeft: "border-l-orange-500",
    rangeColor: "text-orange-600/75",
    desc: "Sensitive groups should limit prolonged outdoor exertion.",
    check: (v) => v >= 101 && v <= 150,
  },
  {
    range: "151 – 200",
    label: "Unhealthy",
    borderLeft: "border-l-red-500",
    rangeColor: "text-red-600/75",
    desc: "Everyone may start to feel health effects outdoors.",
    check: (v) => v >= 151 && v <= 200,
  },
  {
    range: "201 – 300",
    label: "Very Unhealthy",
    borderLeft: "border-l-purple-600",
    rangeColor: "text-purple-600/75",
    desc: "Health alert: risk of health effects increases for everyone.",
    check: (v) => v >= 201 && v <= 300,
  },
  {
    range: "301+",
    label: "Hazardous",
    borderLeft: "border-l-rose-900",
    rangeColor: "text-rose-900/75",
    desc: "Emergency warning: avoid outdoor activity altogether.",
    check: (v) => v >= 301,
  },
];

export function hideSuggestions(els) {
  els.suggestions.classList.add("hidden");
  els.suggestions.innerHTML = "";
}

export function renderSuggestions(els, candidates, onSelect) {
  els.suggestions.innerHTML = "";

  if (!candidates.length) {
    els.suggestions.innerHTML =
      `<li class="px-4 py-2.5 text-xs text-slate-500">No matching places</li>`;
    els.suggestions.classList.remove("hidden");
    return;
  }

  candidates.forEach((place, idx) => {
    const li = document.createElement("li");
    li.setAttribute("role", "option");
    li.dataset.index = String(idx);
    li.className =
      "px-4 py-2.5 cursor-pointer hover:bg-slate-50 transition flex items-center justify-between gap-3";
    li.innerHTML = `
      <div class="min-w-0">
        <p class="text-sm font-medium text-slate-900 truncate">${place.name}</p>
        <p class="text-[11px] text-slate-500 truncate">
          ${[place.admin1, place.country].filter(Boolean).join(", ")}
        </p>
      </div>
      <span class="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
        ${place.countryCode || "—"}
      </span>
    `;
    li.addEventListener("click", () => onSelect(place));
    els.suggestions.appendChild(li);
  });

  els.suggestions.classList.remove("hidden");
}

function addSoftClouds(fxLayer, count = 4, color = "rgba(255, 255, 255, 0.32)") {
  for (let i = 0; i < count; i++) {
    const cloud = document.createElement("div");
    cloud.className = "fx-cloud";
    cloud.style.top = `${10 + i * 42}px`;
    cloud.style.width = `${160 + Math.random() * 110}px`;
    cloud.style.height = `${48 + Math.random() * 28}px`;
    cloud.style.background = color;
    cloud.style.animationDuration = `${18 + Math.random() * 12}s`;
    cloud.style.animationDelay = `${i * -4}s`;
    fxLayer.appendChild(cloud);
  }
}

function getPrecipitationConfig(code) {
  // Drizzle (light -> dense)
  if (code === 51 || code === 56) return { type: "rain", count: 14, minDur: 1.35, maxDur: 1.9, minH: 20, maxH: 30, clouds: 2 };
  if (code === 53) return { type: "rain", count: 20, minDur: 1.1, maxDur: 1.55, minH: 26, maxH: 38, clouds: 3 };
  if (code === 55 || code === 57) return { type: "rain", count: 28, minDur: 0.85, maxDur: 1.25, minH: 32, maxH: 48, clouds: 3 };

  // Rain & rain showers (slight -> violent)
  if (code === 61 || code === 80) return { type: "rain", count: 22, minDur: 1.0, maxDur: 1.45, minH: 28, maxH: 42, clouds: 3 };
  if (code === 63 || code === 66 || code === 81) return { type: "rain", count: 34, minDur: 0.72, maxDur: 1.05, minH: 38, maxH: 56, clouds: 4 };
  if (code === 65 || code === 67 || code === 82) return { type: "rain", count: 52, minDur: 0.48, maxDur: 0.78, minH: 48, maxH: 72, clouds: 4 };

  // Snow (slight -> heavy)
  if (code === 71 || code === 77 || code === 85) return { type: "snow", count: 14, minDur: 7.5, maxDur: 11, minSize: 7, maxSize: 12, clouds: 2 };
  if (code === 73) return { type: "snow", count: 26, minDur: 5.5, maxDur: 8.5, minSize: 9, maxSize: 16, clouds: 3 };
  if (code === 75 || code === 86) return { type: "snow", count: 44, minDur: 3.8, maxDur: 6.2, minSize: 10, maxSize: 20, clouds: 4 };

  // Thunderstorm (95, 96, 99) -> heavy rain + lightning
 // Inside getPrecipitationConfig(code)
if (code >= 95) {
  return {
    type: "rain",
    count: code === 99 ? 58 : code === 96 ? 50 : 44,
    minDur: code === 99 ? 0.42 : 0.48,
    maxDur: code === 99 ? 0.68 : 0.78,
    minH: 48,
    maxH: 76,
    clouds: 4,
    lightning: true,
    lightningDur: code === 99 ? "3.2s" : code === 96 ? "4.8s" : "6.5s",
    lightningOpacity: code === 99 ? "1" : code === 96 ? "0.8" : "0.6",
  };
}

  return null;
}

export function renderWeatherEffect(fxLayer, code) {
  if (!fxLayer) return;
  fxLayer.innerHTML = "";

  const effect = getEffectType(code);
  const precip = getPrecipitationConfig(code);

  if (effect === "clear" && !precip) {
    const leakMain = document.createElement("div");
    leakMain.className = "fx-light-leak";
    const leakSoft = document.createElement("div");
    leakSoft.className = "fx-light-leak-secondary";
    fxLayer.appendChild(leakMain);
    fxLayer.appendChild(leakSoft);
    return;
  }

  if (effect === "cloudy" && !precip) {
    addSoftClouds(fxLayer, 4, "rgba(255, 255, 255, 0.30)");
    return;
  }

  if (precip?.type === "rain") {
    addSoftClouds(fxLayer, precip.clouds, "rgba(203, 213, 225, 0.24)");



    for (let i = 0; i < precip.count; i++) {
      const drop = document.createElement("span");
      const duration = precip.minDur + Math.random() * (precip.maxDur - precip.minDur);
      const height = precip.minH + Math.random() * (precip.maxH - precip.minH);
      drop.className = "fx-rain";
      drop.style.left = `${Math.random() * 100}%`;
      drop.style.height = `${height}px`;
      drop.style.animationDuration = `${duration}s`;
      drop.style.animationDelay = `${-(Math.random() * duration)}s`;
      fxLayer.appendChild(drop);
    }
    return;
  }

  if (precip?.type === "snow") {
    addSoftClouds(fxLayer, precip.clouds, "rgba(241, 245, 249, 0.25)");

    for (let i = 0; i < precip.count; i++) {
      const flake = document.createElement("span");
      const size = precip.minSize + Math.random() * (precip.maxSize - precip.minSize);
      const duration = precip.minDur + Math.random() * (precip.maxDur - precip.minDur);
      flake.className = "fx-snow";
      flake.style.left = `${Math.random() * 100}%`;
      flake.style.width = `${size}px`;
      flake.style.height = `${size}px`;
      flake.style.animationDuration = `${duration}s`;
      flake.style.animationDelay = `${-(Math.random() * duration)}s`;
      fxLayer.appendChild(flake);
    }
  }
}


export function drawAqiRing(svg, aqi, dotColor) {
  if (!svg) return;
  svg.innerHTML = "";

  const ns = "http://www.w3.org/2000/svg";
  const cx = 60;
  const cy = 60;
  const columns = 24;
  const radii = [52, 44, 36];

  const hasAqi = aqi !== null && aqi !== undefined;
  const ratio = !hasAqi ? 0 : Math.min(Math.max(aqi / 200, 0.08), 1);
  const activeColumns = !hasAqi ? 0 : Math.round(ratio * columns);

  for (let col = 0; col < columns; col++) {
    const angle = (col / columns) * Math.PI * 2 - Math.PI / 2;
    const isActive = col < activeColumns;

    radii.forEach((r, rowIdx) => {
      const circle = document.createElementNS(ns, "circle");
      circle.setAttribute("cx", (cx + r * Math.cos(angle)).toFixed(2));
      circle.setAttribute("cy", (cy + r * Math.sin(angle)).toFixed(2));
      circle.setAttribute("r", rowIdx === 0 ? "2.1" : rowIdx === 1 ? "1.9" : "1.7");
      circle.setAttribute("fill", isActive ? dotColor : "#d4d4d8");

      if (isActive) {
        circle.classList.add("aqi-dot-active");
        circle.style.animationDelay = `${col * 35}ms`;
      }

      svg.appendChild(circle);
    });
  }
}

export function renderAqiEffect(fxLayer, aqi) {
  if (!fxLayer) return;
  fxLayer.innerHTML = "";

  const meta = getAqiMeta(aqi);
  const orb = document.createElement("div");
  orb.className = "fx-aqi-orb";
  orb.style.background = `radial-gradient(circle, ${meta.fxColor} 0%, transparent 72%)`;
  fxLayer.appendChild(orb);

  const particleCount = aqi !== null && aqi > 100 ? 18 : 10;
  addSoftClouds(fxLayer, aqi !== null && aqi > 100 ? 3 : 2, meta.fxColor);
  for (let i = 0; i < particleCount; i++) {
    const mote = document.createElement("span");
    const size = 6 + Math.random() * 10;
    const duration = 7 + Math.random() * 6;
    mote.className = "fx-snow";
    mote.style.left = `${Math.random() * 100}%`;
    mote.style.width = `${size}px`;
    mote.style.height = `${size}px`;
    mote.style.background = meta.fxColor;
    mote.style.animationDuration = `${duration}s`;
    mote.style.animationDelay = `${-(Math.random() * duration)}s`;
    fxLayer.appendChild(mote);
  }
}

export function renderHourly(hourlyStrip, times, temps, codes) {
  if (!hourlyStrip) return;

  const safeTimes = Array.isArray(times) ? times : [];
  const safeTemps = Array.isArray(temps) ? temps : [];
  const safeCodes = Array.isArray(codes) ? codes : [];

  const currentHour = new Date().getHours();
  const startIdx = safeTimes.findIndex((iso) => Number(iso?.slice(11, 13)) >= currentHour);
  const offset = startIdx >= 0 ? startIdx : 0;
  const sliceCount = 12;
  const endIdx = Math.min(offset + sliceCount, safeTimes.length);
  const count = endIdx - offset;

  hourlyStrip.innerHTML = "";
  if (count <= 0) {
    hourlyStrip.innerHTML = `<p class="text-xs text-slate-500">No hourly data available.</p>`;
    return;
  }

  const slotW = 84;
  const totalW = count * slotW;
  const graphH = 88;
  const padTop = 30;
  const padBottom = 16;

  const sliceTemps = [];
  const items = [];

  for (let i = offset; i < endIdx; i++) {
    const iso = safeTimes[i] ?? "";
    const rawHour = Number(iso.slice(11, 13));
    const hasHour = Number.isFinite(rawHour);
    const isNow = i === offset;
    const hourLabel = isNow
      ? "Now"
      : hasHour
        ? `${rawHour % 12 || 12}:00 ${rawHour >= 12 ? "PM" : "AM"}`
        : "--";

    const rawTemp = Number(safeTemps[i]);
    const hasTemp =
      safeTemps[i] !== null && safeTemps[i] !== undefined && Number.isFinite(rawTemp);
    const tempVal = hasTemp ? Math.round(rawTemp) : null;
    const { icon } = describeWeatherCode(safeCodes[i]);

    if (tempVal !== null) sliceTemps.push(tempVal);
    items.push({ hourLabel, isNow, tempVal, icon });
  }

  const minT = sliceTemps.length ? Math.min(...sliceTemps) : 0;
  const maxT = sliceTemps.length ? Math.max(...sliceTemps) : 1;
  const range = Math.max(maxT - minT, 1);
  const fallbackY = padTop + (graphH - padTop - padBottom) / 2;

  const points = items.map((item, idx) => {
    const labelX = idx * slotW + slotW / 2;
    const curveX =
      idx === 0 ? 0 : idx === items.length - 1 ? totalW : labelX;
    const normalized =
      item.tempVal === null ? 0.5 : (item.tempVal - minT) / range;
    const y =
      item.tempVal === null
        ? fallbackY
        : padTop + (1 - normalized) * (graphH - padTop - padBottom);
    return { x: curveX, labelX, y, ...item };
  });

  let pathD;
  if (points.length === 1) {
    pathD = `M 0 ${points[0].y} L ${totalW} ${points[0].y}`;
  } else {
    pathD = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const cpX = (prev.x + curr.x) / 2;
      pathD += ` C ${cpX} ${prev.y}, ${cpX} ${curr.y}, ${curr.x} ${curr.y}`;
    }
  }

  const areaD =
    `${pathD} L ${totalW} ${graphH} ` +
    `L 0 ${graphH} Z`;

  const gradId = `hourly-area-grad-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const svgDots = points
    .map(
      (p) => `
      <text
        x="${p.labelX}"
        y="${p.y - 12}"
        text-anchor="middle"
        fill="${p.isNow ? "#0f172a" : "#334155"}"
        font-size="13"
        font-weight="${p.isNow ? "600" : "500"}"
        style="font-variant-numeric: tabular-nums;"
      >${p.tempVal !== null ? `${p.tempVal}°` : "--"}</text>
      <circle
        cx="${p.labelX}"
        cy="${p.y}"
        r="${p.isNow ? "4.5" : "3.5"}"
        fill="#2963d6"
        stroke="#ffffff"
        stroke-width="1.5"
      />
    `
    )
    .join("");

  const track = document.createElement("div");
  track.className = "relative flex flex-nowrap";
  track.style.width = `${totalW}px`;

  items.forEach((item) => {
    const pill = document.createElement("div");
    pill.style.width = `${slotW}px`;
    pill.className = [
      "shrink-0 flex flex-col items-center rounded-2xl py-3 px-1 cursor-default",
      item.isNow ? "hourly-pill-now z-10" : "hourly-pill",
    ].join(" ");

    pill.innerHTML = `
      <span class="text-xs whitespace-nowrap ${item.isNow ? "font-semibold text-slate-900" : "font-medium text-slate-400"}">
        ${item.hourLabel}
      </span>
      <span class="text-2xl leading-none mt-3 mb-2">${item.icon}</span>
      <div style="height: ${graphH}px;" aria-hidden="true"></div>
    `;
    track.appendChild(pill);
  });

  const svgOverlay = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svgOverlay.setAttribute("viewBox", `0 0 ${totalW} ${graphH}`);
  svgOverlay.setAttribute("width", String(totalW));
  svgOverlay.setAttribute("height", String(graphH));
  svgOverlay.setAttribute(
    "class",
    "pointer-events-none absolute left-0 bottom-3 z-20 overflow-visible"
  );
  svgOverlay.innerHTML = `
    <defs>
      <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#2963d6" stop-opacity="0.24" />
        <stop offset="100%" stop-color="#2963d6" stop-opacity="0.02" />
      </linearGradient>
    </defs>
    <path
      d="${areaD}"
      fill="url(#${gradId})"
    />
    <path
      d="${pathD}"
      fill="none"
      stroke="#2963d6"
      stroke-width="2"
      stroke-linecap="round"
    />
    ${svgDots}
  `;

  track.appendChild(svgOverlay);
  hourlyStrip.appendChild(track);
}
function getMoonPhaseLabel(date = new Date()) {
  const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
  const synodicMonth = 29.53058867;
  const daysSince = (date.getTime() - knownNewMoon) / 86400000;
  const phase = ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;

  if (phase < 1.84566) return "New Moon";
  if (phase < 5.53699) return "Waxing Crescent";
  if (phase < 9.22831) return "First Quarter";
  if (phase < 12.91963) return "Waxing Gibbous";
  if (phase < 16.61096) return "Full Moon";
  if (phase < 20.30228) return "Waning Gibbous";
  if (phase < 23.99361) return "Last Quarter";
  if (phase < 27.68493) return "Waning Crescent";
  return "New Moon";
}

export function renderDetails(els, weather, aqResult) {
  if (els.detailVisibility) {
    const km =
      weather?.visibilityM !== null && weather?.visibilityM !== undefined
        ? (weather.visibilityM / 1000).toFixed(1)
        : null;
    els.detailVisibility.textContent = km !== null ? `${km} km` : "--";
  }

  if (els.detailSunrise) {
    els.detailSunrise.textContent = formatShortTime(weather?.sunrise);
  }

  if (els.detailSunset) {
    els.detailSunset.textContent = formatShortTime(weather?.sunset);
  }

  if (els.detailMoon) {
    els.detailMoon.textContent = getMoonPhaseLabel();
  }

  if (els.detailUv) {
    const uv = aqResult?.ok && aqResult.uvIndex !== null ? aqResult.uvIndex.toFixed(1) : null;
    els.detailUv.textContent = uv !== null ? uv : "--";
  }

  if (els.detailPressure) {
    const hpa =
      weather?.pressureHpa !== null && weather?.pressureHpa !== undefined
        ? Math.round(weather.pressureHpa)
        : null;
    els.detailPressure.textContent = hpa !== null ? `${hpa} hPa` : "--";
  }
}

export function renderAirQuality(els, aq) {
  const aqi = aq && aq.ok ? aq.usAqi : null;
  const meta = getAqiMeta(aqi);

  if (els.aqiBadge) els.aqiBadge.textContent = meta.label;
  if (els.aqiSummary) els.aqiSummary.textContent = meta.summary;
  if (els.aqiAccentBar) els.aqiAccentBar.style.backgroundColor = meta.barColor;
  if (els.uvValue) els.uvValue.textContent = aq?.ok && aq.uvIndex !== null ? aq.uvIndex.toFixed(1) : "--";
  if (els.aqiValue) {
  els.aqiValue.textContent = aqi !== null ? Math.round(aqi) : "--";
}

  drawAqiRing(els.aqiRingSvg, aqi, meta.dotColor);
}

export function applyHeroTheme(
  heroSection,
  weatherCode,
  isDay,
  activeTab = "hourly",
  aqi = null
) {
  if (!heroSection) return;

  heroSection.classList.remove(
    "hero-theme-sunny",
    "hero-theme-cloudy",
    "hero-theme-rain",
    "hero-theme-storm",
    "hero-theme-night",
    "hero-aqi-good",
    "hero-aqi-moderate",
    "hero-aqi-sensitive",
    "hero-aqi-unhealthy",
    "hero-aqi-very-unhealthy",
    "hero-aqi-hazardous"
  );

  if (activeTab === "air-quality") {
    if (aqi === null || aqi === undefined) {
      heroSection.classList.add("hero-theme-cloudy");
    } else if (aqi <= 50) {
      heroSection.classList.add("hero-aqi-good");
    } else if (aqi <= 100) {
      heroSection.classList.add("hero-aqi-moderate");
    } else if (aqi <= 150) {
      heroSection.classList.add("hero-aqi-sensitive");
    } else if (aqi <= 200) {
      heroSection.classList.add("hero-aqi-unhealthy");
    } else if (aqi <= 300) {
      heroSection.classList.add("hero-aqi-very-unhealthy");
    } else {
      heroSection.classList.add("hero-aqi-hazardous");
    }
    return;
  }

  if (!isDay) {
    heroSection.classList.add("hero-theme-night");
    return;
  }

  if (weatherCode >= 95) {
    heroSection.classList.add("hero-theme-storm");
  } else if (weatherCode >= 51 && weatherCode <= 82) {
    heroSection.classList.add("hero-theme-rain");
  } else if (
    weatherCode === 2 ||
    weatherCode === 3 ||
    weatherCode === 45 ||
    weatherCode === 48
  ) {
    heroSection.classList.add("hero-theme-cloudy");
  } else {
    heroSection.classList.add("hero-theme-sunny");
  }
}

export function renderHero(els, activeTab, state) {
  const { weather, aqiResult, historyResult, selectedHistoryDay } = state;

  if (els.heroIcon) {
    if (activeTab === "air-quality") {
      els.heroIcon.innerHTML = `<svg width="48" height="48" class="block w-12 h-12 md:w-14 md:h-14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/></svg>`;
    } else {
      const code =
        activeTab === "history"
          ? selectedHistoryDay?.code ?? weather?.weatherCode ?? 0
          : weather?.weatherCode ?? 0;
      const isDay = activeTab === "history" ? 1 : weather?.isDay ?? 1;
      els.heroIcon.innerHTML = getHeroWeatherIcon(code, isDay);
    }
  }

  if (activeTab === "air-quality") {
    const aqi = aqiResult?.ok && aqiResult.usAqi !== null ? Math.round(aqiResult.usAqi) : "--";
    const meta = getAqiMeta(aqiResult?.ok ? aqiResult.usAqi : null);
    const pm25 = aqiResult?.ok && aqiResult.pm25 !== null ? Math.round(aqiResult.pm25) : "--";
    const uv = aqiResult?.ok && aqiResult.uvIndex !== null ? aqiResult.uvIndex.toFixed(1) : "--";

    els.temp.textContent = String(aqi);
    els.tempUnit.textContent = "";
    els.condition.textContent = `${meta.label} Air`;
    els.feelsLikeLine.textContent = `PM2.5: ${pm25} µg/m³ · UV: ${uv}`;
    return;
  }

  if (activeTab === "history") {
    const days = historyResult?.ok ? historyResult.days : [];
    const target = selectedHistoryDay ?? days[days.length - 1] ?? null;

    if (!target) {
      els.temp.textContent = "--";
      els.tempUnit.textContent = "°";
      els.condition.textContent = "History unavailable";
      els.feelsLikeLine.textContent = "Past 10 Days";
      return;
    }

    const { label } = describeWeatherCode(target.code);
    const dateLabel = new Date(`${target.date}T00:00:00`).toLocaleDateString([], {
      weekday: "short",
      month: "short",
      day: "numeric",
    });

    const highs = days.map((d) => d.maxC).filter((v) => v !== null);
    const lows = days.map((d) => d.minC).filter((v) => v !== null);
    const warmest = highs.length ? `${Math.round(Math.max(...highs))}°` : "--";
    const coolest = lows.length ? `${Math.round(Math.min(...lows))}°` : "--";

    els.temp.textContent = target.maxC !== null ? String(Math.round(target.maxC)) : "--";
    els.tempUnit.textContent = "°";
    els.condition.textContent = `${dateLabel} · ${label}`;
    els.feelsLikeLine.textContent =
      `Low ${target.minC !== null ? `${Math.round(target.minC)}°` : "--"} · 10d Range ${coolest}–${warmest}`;
    return;
  }

  const roundedTemp =
    weather?.tempC !== null && weather?.tempC !== undefined ? Math.round(weather.tempC) : "--";
  const roundedFeels =
    weather?.feelsLikeC !== null && weather?.feelsLikeC !== undefined
      ? Math.round(weather.feelsLikeC)
      : "--";
  const { label } = describeWeatherCode(weather?.weatherCode ?? null);

  els.temp.textContent = String(roundedTemp);
  els.tempUnit.textContent = "°";
  els.condition.textContent = label;
  els.feelsLikeLine.textContent = `Feels like ${roundedFeels}°`;
}

function formatShortTime(isoStr) {
  if (!isoStr || !isoStr.includes("T")) return "--";
  const timePart = isoStr.slice(11, 16);
  const [hStr, mStr] = timePart.split(":");
  const h = Number(hStr);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${mStr} ${suffix}`;
}

export function renderHistory(historyList, history, selectedDate) {
  if (!historyList) return;
  historyList.innerHTML = "";

  if (!history || !history.ok || !history.days.length) {
    historyList.innerHTML = `<p class="text-xs text-slate-500">Past 10-day history unavailable.</p>`;
    return;
  }

  history.days.forEach((day) => {
    const { label, icon } = describeWeatherCode(day.code);
    const formattedDate = new Date(`${day.date}T00:00:00`).toLocaleDateString([], {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    const hi = day.maxC !== null ? `${Math.round(day.maxC)}°` : "--";
    const lo = day.minC !== null ? `${Math.round(day.minC)}°` : "--";
    const feelsHi = day.feelsLikeMaxC !== null ? `${Math.round(day.feelsLikeMaxC)}°C` : "--";
    const precip = day.precipMm !== null ? `${day.precipMm.toFixed(1)} mm` : "--";
    const windMax = day.windMaxKmh !== null ? `${Math.round(day.windMaxKmh)} km/h` : "--";
    const sunrise = formatShortTime(day.sunrise);
    const sunset = formatShortTime(day.sunset);
    const isSelected = day.date === selectedDate;

    const card = document.createElement("div");
    card.dataset.date = day.date;
    card.className = isSelected
      ? "rounded-xl bg-slate-900 text-white transition-colors duration-300 overflow-hidden"
      : "rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-900 transition-colors duration-300 overflow-hidden";

    card.innerHTML = `
      <button
        type="button"
        aria-expanded="${String(isSelected)}"
        class="w-full flex items-center justify-between px-3.5 py-2.5 text-sm text-left cursor-pointer"
      >
        <div class="flex items-center gap-3 min-w-0">
          <span class="text-xl leading-none">${icon}</span>
          <div class="min-w-0">
            <p class="font-medium truncate">${formattedDate}</p>
            <p data-sublabel class="text-[11px] ${isSelected ? "text-slate-300" : "text-slate-500"} truncate">${label}</p>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0 tabular-nums font-semibold">
          <span>${hi}</span>
          <span class="text-slate-400 font-normal">${lo}</span>
          <svg
            data-chevron
            class="h-3.5 w-3.5 transition-transform duration-300 ${isSelected ? "rotate-180 text-slate-300" : "text-slate-400"}"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
      </button>

      <div class="history-details" data-open="${String(isSelected)}">
        <div class="history-details-inner">
          <div data-grid class="grid grid-cols-2 gap-x-4 gap-y-2.5 px-3.5 pb-3.5 pt-2 text-xs border-t ${isSelected ? "border-white/10" : "border-slate-200"}">
            <div>
              <p data-detail-label class="${isSelected ? "text-slate-400" : "text-slate-500"}">Feels like high</p>
              <p class="font-semibold tabular-nums mt-0.5">${feelsHi}</p>
            </div>
            <div>
              <p data-detail-label class="${isSelected ? "text-slate-400" : "text-slate-500"}">Precipitation</p>
              <p class="font-semibold tabular-nums mt-0.5">${precip}</p>
            </div>
            <div>
              <p data-detail-label class="${isSelected ? "text-slate-400" : "text-slate-500"}">Max wind</p>
              <p class="font-semibold tabular-nums mt-0.5">${windMax}</p>
            </div>
            <div>
              <p data-detail-label class="${isSelected ? "text-slate-400" : "text-slate-500"}">Sunrise / Sunset</p>
              <p class="font-semibold tabular-nums mt-0.5">${sunrise} · ${sunset}</p>
            </div>
          </div>
        </div>
      </div>
    `;

    historyList.appendChild(card);
  });
}

export function updateHistorySelection(historyList, selectedDate) {
  if (!historyList) return;
  const cards = historyList.querySelectorAll("[data-date]");

  cards.forEach((card) => {
    const isSelected = card.dataset.date === selectedDate;
    const btn = card.querySelector("button");
    const details = card.querySelector(".history-details");
    const inner = card.querySelector(".history-details-inner");
    const chevron = card.querySelector("[data-chevron]");
    const sublabel = card.querySelector("[data-sublabel]");
    const grid = card.querySelector("[data-grid]");
    const labels = card.querySelectorAll("[data-detail-label]");

    card.className = isSelected
      ? "rounded-xl bg-slate-900 text-white transition-colors duration-300 overflow-hidden"
      : "rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-900 transition-colors duration-300 overflow-hidden";

    btn?.setAttribute("aria-expanded", String(isSelected));

    if (details && inner) {
      details.dataset.open = String(isSelected);
      details.style.maxHeight = isSelected ? `${inner.scrollHeight + 16}px` : "0px";
      details.style.opacity = isSelected ? "1" : "0";
      details.style.transform = isSelected ? "translateY(0)" : "translateY(-6px)";
    }

    if (chevron) {
      chevron.setAttribute(
        "class",
        isSelected
          ? "h-3.5 w-3.5 transition-transform duration-300 rotate-180 text-slate-300"
          : "h-3.5 w-3.5 transition-transform duration-300 text-slate-400"
      );
    }

    if (sublabel) {
      sublabel.className = isSelected
        ? "text-[11px] text-slate-300 truncate"
        : "text-[11px] text-slate-500 truncate";
    }

    if (grid) {
      grid.className = isSelected
        ? "grid grid-cols-2 gap-x-4 gap-y-2.5 px-3.5 pb-3.5 pt-2 text-xs border-t border-white/10"
        : "grid grid-cols-2 gap-x-4 gap-y-2.5 px-3.5 pb-3.5 pt-2 text-xs border-t border-slate-200";
    }

    labels.forEach((el) => {
      el.className = isSelected ? "text-slate-400" : "text-slate-500";
    });
  });
}

function getPollutantRingMeta(value, maxScale) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return { stroke: "#cbd5e1", ratio: 0, status: "No data" };
  }

  const num = Number(value);
  const ratio = Math.min(Math.max(num / maxScale, 0.08), 1);

  if (ratio <= 0.35) {
    return { stroke: "#10b981", ratio, status: "Good" }; // green
  }
  if (ratio <= 0.65) {
    return { stroke: "#f59e0b", ratio, status: "Moderate" }; // amber
  }
  if (ratio <= 0.85) {
    return { stroke: "#f97316", ratio, status: "Elevated" }; // orange
  }
  return { stroke: "#ef4444", ratio, status: "High" }; // red
}

export function renderAqPollutants(container, aqResult) {
  if (!container) return;

  if (!aqResult?.ok) {
    container.innerHTML =
      `<p class="text-xs text-slate-500 col-span-full">Pollutant breakdown unavailable right now.</p>`;
    return;
  }

  const fmt = (val, decimals = 1) =>
    val !== null && val !== undefined && Number.isFinite(Number(val))
      ? Number(val).toFixed(decimals).replace(/\.0$/, "")
      : "--";

  // Reference scales for green -> red ring fill
  const items = [
    { symbol: "PM2.5", name: "Fine particles", raw: aqResult.pm25, max: 55, decimals: 1, unit: "µg/m³" },
    { symbol: "PM10", name: "Coarse particles", raw: aqResult.pm10, max: 150, decimals: 1, unit: "µg/m³" },
    { symbol: "O₃", name: "Ozone", raw: aqResult.o3, max: 180, decimals: 0, unit: "µg/m³" },
    { symbol: "NO₂", name: "Nitrogen dioxide", raw: aqResult.no2, max: 100, decimals: 1, unit: "µg/m³" },
    { symbol: "SO₂", name: "Sulphur dioxide", raw: aqResult.so2, max: 75, decimals: 1, unit: "µg/m³" },
    { symbol: "CO", name: "Carbon monoxide", raw: aqResult.co, max: 4000, decimals: 0, unit: "µg/m³" },
  ];

  const radius = 22;
  const circumference = 2 * Math.PI * radius;

  container.innerHTML = items
    .map((p) => {
      const { stroke, ratio, status } = getPollutantRingMeta(p.raw, p.max);
      const dashOffset = (circumference * (1 - ratio)).toFixed(2);
      const displayVal = fmt(p.raw, p.decimals);

      return `
        <div class="rounded-xl bg-white p-3.5 md:p-4 flex items-center gap-3.5">
          <!-- Simple O-Ring with centered number -->
          <div class="relative w-14 h-14 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 56 56" class="w-14 h-14 -rotate-90" aria-hidden="true">
              <circle
                cx="28"
                cy="28"
                r="${radius}"
                fill="none"
                stroke="#e2e8f0"
                stroke-width="4.5"
              />
              <circle
                cx="28"
                cy="28"
                r="${radius}"
                fill="none"
                stroke="${stroke}"
                stroke-width="4.5"
                stroke-linecap="round"
                stroke-dasharray="${circumference.toFixed(2)}"
                stroke-dashoffset="${dashOffset}"
                class="transition-all duration-500"
              />
            </svg>
            <span class="absolute text-xs font-semibold tabular-nums text-slate-900 leading-none">
              ${displayVal}
            </span>
          </div>

          <!-- Title & unit on the right -->
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold text-slate-900 truncate">${p.symbol}</p>
            <p class="text-[11px] text-slate-500 truncate">${p.name}</p>
            <div class="flex items-center gap-2 mt-1 text-[10px] text-slate-400 tabular-nums">
              <span>${p.unit}</span>
              <span>·</span>
              <span class="font-medium text-slate-600">${status}</span>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

export function renderAqLevels(container, currentAqi = null) {
  if (!container) return;

  container.innerHTML = AQI_LEVELS_GUIDE.map((lvl) => {
    const isCurrent =
      currentAqi !== null && currentAqi !== undefined && lvl.check(currentAqi);

    return `
      <div class="rounded-xl p-3.5 !border-l-4 ${lvl.borderLeft} cursor-default ${
        isCurrent ? "hourly-pill-now z-10" : "aqi-level-pill"
      }">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <p class="text-xs md:text-sm font-semibold text-slate-900">
            ${lvl.label}
          </p>
          <span class="text-xs md:text-sm font-semibold ${lvl.rangeColor} tabular-nums">
            ${lvl.range}
          </span>
        </div>
        <p class="text-xs text-slate-500 leading-relaxed mt-1.5">${lvl.desc}</p>
      </div>`;
  }).join("");
}
export function showError(els, message, updatedText = "Error") {
  els.error.textContent = message;
  els.error.classList.remove("hidden");
  els.updated.textContent = updatedText;
}