const WMO = {
  0: { label: "Clear", icon: "sun" },
  1: { label: "Mostly clear", icon: "sun" },
  2: { label: "Partly cloudy", icon: "cloud-sun" },
  3: { label: "Overcast", icon: "cloud" },
  45: { label: "Fog", icon: "fog" },
  48: { label: "Icy fog", icon: "fog" },
  51: { label: "Light drizzle", icon: "rain" },
  53: { label: "Drizzle", icon: "rain" },
  55: { label: "Heavy drizzle", icon: "rain" },
  61: { label: "Light rain", icon: "rain" },
  63: { label: "Rain", icon: "rain" },
  65: { label: "Heavy rain", icon: "rain" },
  71: { label: "Light snow", icon: "snow" },
  73: { label: "Snow", icon: "snow" },
  75: { label: "Heavy snow", icon: "snow" },
  80: { label: "Showers", icon: "rain" },
  81: { label: "Showers", icon: "rain" },
  82: { label: "Heavy showers", icon: "rain" },
  95: { label: "Thunderstorm", icon: "storm" },
  96: { label: "Storm + hail", icon: "storm" },
  99: { label: "Storm + hail", icon: "storm" },
};

export function describeWeatherCode(code) {
  return WMO[code] ?? { label: "Unknown", icon: "cloud" };
}

function placeLabel(...parts) {
  return parts.filter(Boolean).join(", ");
}

const LOCATORS = [
  async () => {
    const res = await fetch("https://ipwho.is/", { signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(`ipwho.is ${res.status}`);
    const data = await res.json();
    if (!data?.success || typeof data.latitude !== "number") throw new Error("ipwho.is empty");
    return {
      latitude: data.latitude,
      longitude: data.longitude,
      label: placeLabel(data.city, data.region_code ?? data.region) || "Current location",
    };
  },
  async () => {
    const res = await fetch("https://get.geojs.io/v1/ip/geo.json", {
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error(`geojs ${res.status}`);
    const data = await res.json();
    const latitude = Number(data.latitude);
    const longitude = Number(data.longitude);
    if (Number.isNaN(latitude) || Number.isNaN(longitude)) throw new Error("geojs empty");
    return {
      latitude,
      longitude,
      label: placeLabel(data.city, data.region) || "Current location",
    };
  },
  async () => {
    const res = await fetch("https://ipapi.co/json/", {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error(`ipapi.co ${res.status}`);
    const data = await res.json();
    if (typeof data.latitude !== "number" || typeof data.longitude !== "number") {
      throw new Error("ipapi.co empty");
    }
    return {
      latitude: data.latitude,
      longitude: data.longitude,
      label: placeLabel(data.city, data.region_code ?? data.region) || "Current location",
    };
  },
];

export async function locateByIp() {
  const errors = [];
  for (const locate of LOCATORS) {
    try {
      return await locate();
    } catch (err) {
      errors.push(err.message);
    }
  }
  throw new Error(`IP geolocation failed (${errors.join("; ")})`);
}

export async function fetchForecast({ latitude, longitude }) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set(
    "current",
    "temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m,apparent_temperature",
  );
  url.searchParams.set("daily", "weather_code,temperature_2m_max,temperature_2m_min");
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", "1");
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Weather fetch failed (${res.status})`);
  const data = await res.json();
  const code = data.current?.weather_code;
  const described = describeWeatherCode(code);
  return {
    temperature: data.current?.temperature_2m,
    apparent: data.current?.apparent_temperature,
    humidity: data.current?.relative_humidity_2m,
    wind: data.current?.wind_speed_10m,
    high: data.daily?.temperature_2m_max?.[0],
    low: data.daily?.temperature_2m_min?.[0],
    code,
    ...described,
    units: {
      temperature: data.current_units?.temperature_2m ?? "°C",
      wind: data.current_units?.wind_speed_10m ?? "km/h",
    },
  };
}

export function composeWeather(forecast, location) {
  return {
    ...forecast,
    latitude: location.latitude,
    longitude: location.longitude,
    place: location.label,
  };
}

export async function getWeather(config) {
  let { latitude, longitude, label } = config.weather ?? {};
  if (latitude == null || longitude == null) {
    const located = await locateByIp();
    latitude = located.latitude;
    longitude = located.longitude;
    label = located.label;
  }
  const forecast = await fetchForecast({ latitude, longitude });
  return composeWeather(forecast, { latitude, longitude, label });
}
