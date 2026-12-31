import { searchLocations, getWeather, getAirQuality, getPast10Days } from "./api.js";
import { getAqiMeta } from "./utils.js";
import {
  hideSuggestions,
  renderSuggestions,
  applyHeroTheme,
  renderHero,
  renderWeatherEffect,
  drawAqiRing,
  renderDetails,
  renderAqiEffect,
  renderHourly,
  renderAirQuality,
  renderHistory,
  updateHistorySelection,
  showError,
  renderAqPollutants,
  renderAqLevels,
} from "./render.js";

const els = {
  bg: document.getElementById("app-bg"),
  brandDot: document.getElementById("brand-dot"),
  wrapper: document.getElementById("search-wrapper"),
  form: document.getElementById("search-form"),
  input: document.getElementById("city-input"),
  suggestions: document.getElementById("suggestions-list"),
  fxLayer: document.getElementById("weather-fx"),
  heroSection: document.getElementById("hero-section"),
  heroSwap: document.getElementById("hero-swap"),
  heroIcon: document.getElementById("hero-icon"),
  cityLabel: document.getElementById("city-label"),
  subtitle: document.getElementById("location-subtitle"),
  temp: document.getElementById("temp-value"),
  tempUnit: document.getElementById("temp-unit"),
  cardTemp: document.getElementById("card-temp"),
  condition: document.getElementById("condition-label"),
  feelsLikeLine: document.getElementById("feels-like-line"),
  wind: document.getElementById("wind-value"),
  humidity: document.getElementById("humidity-value"),
  dayBadge: document.getElementById("day-badge"),
  hourlyStrip: document.getElementById("hourly-strip"),
  error: document.getElementById("error-box"),
  updated: document.getElementById("updated-at"),
  refresh: document.getElementById("refresh-btn"),
  tabHourly: document.getElementById("tab-hourly"),
  tabAirQuality: document.getElementById("tab-air-quality"),
  tabHistory: document.getElementById("tab-history"),
  hourlyCard: document.getElementById("hourly-card"),
  airQualityCard: document.getElementById("air-quality-card"),
  aqDetailsCard: document.getElementById("air-quality-details-card"),
  historyCard: document.getElementById("history-card"),
  historyList: document.getElementById("history-list"),
  aqiRingSvg: document.getElementById("aqi-ring-svg"),
  aqiAccentBar: document.getElementById("aqi-accent-bar"),
  aqiSummary: document.getElementById("aqi-summary"),
  aqiBadge: document.getElementById("aqi-badge"),
  aqiValue: document.getElementById("aqi-value"),
  pm25Value: document.getElementById("pm25-value"),
  uvValue: document.getElementById("aqi-uv-value"),
  detailsCard: document.getElementById("details-card"),
  detailVisibility: document.getElementById("detail-visibility"),
  detailSunrise: document.getElementById("detail-sunrise"),
  detailSunset: document.getElementById("detail-sunset"),
  detailMoon: document.getElementById("detail-moon"),
  detailUv: document.getElementById("detail-uv"),
  detailPressure: document.getElementById("detail-pressure"),
  aqSubtabPollutants: document.getElementById("aq-subtab-pollutants"),
  aqSubtabLevels: document.getElementById("aq-subtab-levels"),
  aqPanelPollutants: document.getElementById("aq-panel-pollutants"),
  aqPanelLevels: document.getElementById("aq-panel-levels"),
};

let activeLocation = null;
let activeTab = "hourly";
let lastWeatherData = null;
let lastAqiData = null;
let lastHistoryData = null;
let selectedHistoryDay = null;
let heroFadeTimer = null;
let debounceTimer = null;
let suggestController = null;

function syncHeroAndFx() {
  const aqi = lastAqiData?.ok ? lastAqiData.usAqi : null;
  const activeCode =
    activeTab === "history"
      ? selectedHistoryDay?.code ?? lastWeatherData?.weatherCode
      : lastWeatherData?.weatherCode;

  applyHeroTheme(els.heroSection, activeCode, lastWeatherData?.isDay ?? 1, activeTab, aqi);

  clearTimeout(heroFadeTimer);
  els.heroSwap.classList.add("opacity-0");

  heroFadeTimer = setTimeout(() => {
    renderHero(els, activeTab, {
      weather: lastWeatherData,
      aqiResult: lastAqiData,
      historyResult: lastHistoryData,
      selectedHistoryDay,
    });
    els.heroSwap.classList.remove("opacity-0");
  }, 110);

  if (activeTab === "hourly") {
    if (lastWeatherData?.weatherCode !== null && lastWeatherData?.weatherCode !== undefined) {
      renderWeatherEffect(els.fxLayer, lastWeatherData.weatherCode);
    }
  } else if (activeTab === "air-quality") {
    drawAqiRing(els.aqiRingSvg, aqi, getAqiMeta(aqi).dotColor);
    renderAqiEffect(els.fxLayer, aqi);
  } else if (activeTab === "history") {
    if (activeCode !== null && activeCode !== undefined) {
      renderWeatherEffect(els.fxLayer, activeCode);
    }
  }
}

function handleSelectHistoryDay(day) {
  selectedHistoryDay = selectedHistoryDay?.date === day.date ? null : day;
  updateHistorySelection(els.historyList, selectedHistoryDay?.date ?? null);
  syncHeroAndFx();
}

function setActiveTab(tab) {
  activeTab = tab;
  const isHourly = tab === "hourly";
  const isAq = tab === "air-quality";
  const isHistory = tab === "history";

  els.hourlyCard.classList.toggle("hidden", !isHourly);
  els.airQualityCard.classList.toggle("hidden", !isAq);
  els.aqDetailsCard?.classList.toggle("hidden", !isAq);
  els.historyCard.classList.toggle("hidden", !isHistory);
  els.detailsCard?.classList.toggle("hidden", !isHourly);

  const activeClasses = "rounded-xl bg-slate-900 text-white py-2 text-xs font-semibold transition";
  const inactiveClasses = "rounded-xl text-slate-500 hover:text-slate-900 py-2 text-xs font-semibold transition";

  [
    [els.tabHourly, isHourly],
    [els.tabAirQuality, isAq],
    [els.tabHistory, isHistory],
  ].forEach(([btn, active]) => {
    btn.setAttribute("aria-pressed", String(active));
    btn.className = active ? activeClasses : inactiveClasses;
  });

  if (isHistory) {
    updateHistorySelection(els.historyList, selectedHistoryDay?.date ?? null);
  }

  syncHeroAndFx();
}

function setAqSubtab(subtab) {
  const isPollutants = subtab === "pollutants";

  els.aqPanelPollutants?.classList.toggle("hidden", !isPollutants);
  els.aqPanelLevels?.classList.toggle("hidden", isPollutants);

  const activeCls =
    "rounded-lg bg-black text-white shadow-sm px-3.5 py-1.5 text-xs font-semibold transition";
  const inactiveCls =
    "rounded-lg text-slate-500 hover:text-slate-900 px-3.5 py-1.5 text-xs font-semibold transition";

  if (els.aqSubtabPollutants) {
    els.aqSubtabPollutants.setAttribute("aria-selected", String(isPollutants));
    els.aqSubtabPollutants.className = isPollutants ? activeCls : inactiveCls;
  }
  if (els.aqSubtabLevels) {
    els.aqSubtabLevels.setAttribute("aria-selected", String(!isPollutants));
    els.aqSubtabLevels.className = !isPollutants ? activeCls : inactiveCls;
  }
}

async function renderWeatherForLocation(location) {
  els.error.classList.add("hidden");
  els.cityLabel.textContent = location.name;
  els.subtitle.textContent = location.label;
  els.updated.textContent = "Updating...";

  const [result, aqResult, historyResult] = await Promise.all([
    getWeather(location.latitude, location.longitude),
    getAirQuality(location.latitude, location.longitude),
    getPast10Days(location.latitude, location.longitude),
  ]);

  if (!result.ok) {
    showError(els, `Could not load weather: ${result.error}`, "Offline");
    return;
  }

  activeLocation = location;
  lastWeatherData = result;
  lastAqiData = aqResult;
  lastHistoryData = historyResult;
  selectedHistoryDay = null; // keep all 10-day cards collapsed on load

  const roundedTemp = result.tempC !== null ? Math.round(result.tempC) : "--";
  els.cardTemp.textContent = roundedTemp;
  els.wind.textContent = result.windKmh !== null ? Math.round(result.windKmh) : "--";
  els.humidity.textContent = result.humidity ?? "--";
  els.dayBadge.textContent = result.isDay === 1 ? "Daytime" : "Night";

  renderHourly(els.hourlyStrip, result.hourlyTimes, result.hourlyTemps, result.hourlyCodes);
  renderDetails(els, result, aqResult);
  renderAirQuality(els, aqResult);
  renderAqPollutants(els.aqPanelPollutants, aqResult);
  renderAqLevels(els.aqPanelLevels, aqResult?.ok ? aqResult.usAqi : null);
  renderHistory(els.historyList, historyResult, null);
  updateHistorySelection(els.historyList, null);
  setActiveTab(activeTab);

  els.updated.textContent = `Updated ${new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

async function handleSearch(query) {
  hideSuggestions(els);
  const trimmed = query.trim();
  if (!trimmed) {
    showError(els, "Enter a city or town name.", "Idle");
    return;
  }

  els.error.classList.add("hidden");
  els.updated.textContent = "Searching place...";

  const geo = await searchLocations(trimmed, { count: 6 });
  if (!geo.ok) {
    showError(els, geo.error, "Not found");
    return;
  }

  if (!geo.candidates.length) {
    showError(els, `No place found for "${trimmed}".`, "Not found");
    return;
  }

  await renderWeatherForLocation(geo.candidates[0]);
}

els.input.addEventListener("input", () => {
  const query = els.input.value.trim();
  clearTimeout(debounceTimer);

  if (suggestController) {
    suggestController.abort();
  }

  if (query.length < 2) {
    hideSuggestions(els);
    return;
  }

  debounceTimer = setTimeout(async () => {
    suggestController = new AbortController();
    const res = await searchLocations(query, {
      count: 6,
      signal: suggestController.signal,
    });

    if (!res.ok) {
      if (!res.aborted) hideSuggestions(els);
      return;
    }

    renderSuggestions(els, res.candidates, (place) => {
      els.input.value = place.label;
      hideSuggestions(els);
      renderWeatherForLocation(place);
    });
  }, 250);
});

els.input.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    hideSuggestions(els);
  }
});

document.addEventListener("click", (event) => {
  if (!els.wrapper.contains(event.target)) {
    hideSuggestions(els);
  }
});

els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  clearTimeout(debounceTimer);
  handleSearch(els.input.value);
});

els.refresh.addEventListener("click", () => {
  if (activeLocation) {
    renderWeatherForLocation(activeLocation);
  } else {
    handleSearch(els.input.value);
  }
});

els.tabHourly.addEventListener("click", () => setActiveTab("hourly"));
els.tabAirQuality.addEventListener("click", () => setActiveTab("air-quality"));
els.tabHistory.addEventListener("click", () => setActiveTab("history"));
els.aqSubtabPollutants?.addEventListener("click", () => setAqSubtab("pollutants"));
els.aqSubtabLevels?.addEventListener("click", () => setAqSubtab("levels"));

els.historyList.addEventListener("click", (event) => {
  const card = event.target.closest("[data-date]");
  if (!card || !els.historyList.contains(card)) return;

  const date = card.dataset.date;
  const day = lastHistoryData?.days?.find((d) => d.date === date);
  if (!day) return;

  handleSelectHistoryDay(day);
});

setActiveTab(activeTab);
handleSearch(els.input.value);