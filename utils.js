
export function formatIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getAqiMeta(aqi) {
  if (aqi === null) {
    return {
      label: "--",
      barColor: "#cbd5e1",
      dotColor: "#94a3b8",
      fxColor: "rgba(148, 163, 184, 0.25)",
      summary: "Air quality data is currently unavailable.",
    };
  }
  if (aqi <= 50) {
    return {
      label: "Fair",
      barColor: "#22c55e",
      dotColor: "#0f172a",
      fxColor: "rgba(52, 211, 153, 0.32)",
      summary: "Air quality is generally acceptable for most individuals.",
    };
  }
  if (aqi <= 100) {
    return {
      label: "Moderate",
      barColor: "#eab308",
      dotColor: "#ca8a04",
      fxColor: "rgba(250, 204, 21, 0.30)",
      summary: "Acceptable, though sensitive groups should limit prolonged exertion.",
    };
  }
  if (aqi <= 150) {
    return {
      label: "Sensitive",
      barColor: "#f97316",
      dotColor: "#ea580c",
      fxColor: "rgba(251, 146, 60, 0.32)",
      summary: "Sensitive groups may experience minor irritation outdoors.",
    };
  }
  if (aqi <= 50) {
    return {
      label: "Fair",
      barColor: "#22c55e",
      dotColor: "#0f172a",
      fxColor: "rgba(110, 231, 183, 0.58)", // brighter mint green for daytime sky
      summary: "Air quality is generally acceptable for most individuals.",
    };
  }
  return {
    label: "Poor",
    barColor: "#ef4444",
    dotColor: "#dc2626",
    fxColor: "rgba(248, 113, 113, 0.32)",
    summary: "Consider reducing heavy outdoor activity right now.",
  };
}
const ICONS = {
  sun: `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 36 36"><!-- Icon from Twitter Emoji by Twitter - https://creativecommons.org/licenses/by/4.0/ --><path fill="#ffac33" d="M16 2s0-2 2-2s2 2 2 2v2s0 2-2 2s-2-2-2-2zm18 14s2 0 2 2s-2 2-2 2h-2s-2 0-2-2s2-2 2-2zM4 16s2 0 2 2s-2 2-2 2H2s-2 0-2-2s2-2 2-2zm5.121-8.707s1.414 1.414 0 2.828s-2.828 0-2.828 0L4.878 8.708s-1.414-1.414 0-2.829c1.415-1.414 2.829 0 2.829 0zm21 21s1.414 1.414 0 2.828s-2.828 0-2.828 0l-1.414-1.414s-1.414-1.414 0-2.828s2.828 0 2.828 0zm-.413-18.172s-1.414 1.414-2.828 0s0-2.828 0-2.828l1.414-1.414s1.414-1.414 2.828 0s0 2.828 0 2.828zm-21 21s-1.414 1.414-2.828 0s0-2.828 0-2.828l1.414-1.414s1.414-1.414 2.828 0s0 2.828 0 2.828zM16 32s0-2 2-2s2 2 2 2v2s0 2-2 2s-2-2-2-2z" /><circle cx="18" cy="18" r="10" fill="#ffac33" /></svg>`,
  rain: `<svg class="w-6 h-6 text-sky-500 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/></svg>`,
};

// utils.js
export function describeWeatherCode(code) {
  if (code === 0) return { label: "Clear sky", icon: "☀️" };
  if (code === 1) return { label: "Mainly clear", icon: "🌤️" };
  if (code === 2) return { label: "Partly cloudy", icon: "⛅" };
  if (code === 3) return { label: "Overcast", icon: "☁️" };
  if (code >= 61 && code <= 67) return { label: "Rain", icon: "🌧️" };
  if (code >= 95) return { label: "Thunderstorm", icon: "⛈️" };
  return { label: "Variable", icon: "🌡️" };
}

export function getEffectType(code) {
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) {
    return "rain";
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return "snow";
  }
  if (code === 1 || code === 2 || code === 3 || code === 45 || code === 48) {
    return "cloudy";
  }
  return "clear";
}
export function getHeroWeatherIcon(code, isDay = 1) {
  const base = (paths) =>
    `<svg class="block w-12 h-12 md:w-14 md:h-14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;

  // Thunderstorm (95-99)
  if (code >= 95) {
    return base(
      `<path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973"/><path d="m13 12-3 5h4l-3 5"/>`
    );
  }

  // Snow (71-77, 85-86)
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return base(
      `<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 15h.01"/><path d="M8 19h.01"/><path d="M12 17h.01"/><path d="M12 21h.01"/><path d="M16 15h.01"/><path d="M16 19h.01"/>`
    );
  }

  // Rain / Drizzle / Showers (51-67, 80-82)
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return base(
      `<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>`
    );
  }

  // Fog (45, 48)
  if (code === 45 || code === 48) {
    return base(
      `<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 17H7"/><path d="M17 21H9"/>`
    );
  }

  // Overcast (3)
  if (code === 3) {
    return base(
      `<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>`
    );
  }

  // Partly Cloudy (1, 2)
  if (code === 1 || code === 2) {
    if (!isDay) {
      return base(
        `<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/><path d="M13 16a3 3 0 0 0 0 6h4a2.5 2.5 0 0 0 0-5 3.5 3.5 0 0 0-4-1Z"/>`
      );
    }
    return base(
      `<path d="M12 2v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="M20 12h2"/><path d="m19.07 4.93-1.41 1.41"/><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>`
    );
  }

  // Clear Night (0, isDay = 0)
  if (!isDay) {
    return base(`<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>`);
  }

  // Clear / Sunny (0, isDay = 1)
  return base(
    `<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>`
  );
}