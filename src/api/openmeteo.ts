import type { Weather } from "../model/core";

const DAILY = "precipitation_sum,temperature_2m_mean,temperature_2m_min,temperature_2m_max,et0_fao_evapotranspiration,relative_humidity_2m_mean,soil_moisture_0_to_7cm_mean";
export const PAST_DAYS = 45;
export const FORECAST_DAYS = 16;

export interface ForecastWeather extends Weather {
  code: (number | null)[];
  rainProb: (number | null)[];
  timezone: string;
  elevation: number;
}

interface RawDaily {
  time: string[];
  precipitation_sum: (number | null)[];
  temperature_2m_mean: (number | null)[];
  temperature_2m_min: (number | null)[];
  temperature_2m_max: (number | null)[];
  et0_fao_evapotranspiration: (number | null)[];
  relative_humidity_2m_mean?: (number | null)[];
  soil_moisture_0_to_7cm_mean?: (number | null)[];
  weather_code?: (number | null)[];
  precipitation_probability_max?: (number | null)[];
}

const num = (a: (number | null)[]) => a.map((v) => (v == null ? NaN : v));
const rainNum = (a: (number | null)[]) => a.map((v) => (v == null ? 0 : v));

function toWeather(d: RawDaily): Weather {
  return {
    time: d.time,
    rain: rainNum(d.precipitation_sum),
    tmean: num(d.temperature_2m_mean),
    tmin: num(d.temperature_2m_min),
    tmax: num(d.temperature_2m_max),
    et0: rainNum(d.et0_fao_evapotranspiration),
    rh: d.relative_humidity_2m_mean ? num(d.relative_humidity_2m_mean) : undefined,
    soil: d.soil_moisture_0_to_7cm_mean ? num(d.soil_moisture_0_to_7cm_mean) : undefined,
  };
}

async function getJson(url: string, signal?: AbortSignal): Promise<any> {
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new Error("offline");
  }
  if (!res.ok) {
    let reason = "";
    try { reason = (await res.json()).reason ?? ""; } catch { /* egal */ }
    throw new Error(res.status === 429 ? "limit" : "server:" + reason);
  }
  return res.json();
}

export async function fetchForecast(lat: number, lon: number, signal?: AbortSignal): Promise<ForecastWeather> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    `&daily=weather_code,precipitation_probability_max,${DAILY}` +
    `&past_days=${PAST_DAYS}&forecast_days=${FORECAST_DAYS}&timezone=auto`;
  const j = await getJson(url, signal);
  return {
    ...toWeather(j.daily),
    code: j.daily.weather_code ?? [],
    rainProb: j.daily.precipitation_probability_max ?? [],
    timezone: j.timezone,
    elevation: j.elevation,
  };
}

/** Wetter für viele Punkte in einer Anfrage (für die Karte) */
export async function fetchGrid(points: [number, number][], signal?: AbortSignal): Promise<Weather[]> {
  const lats = points.map((p) => p[0].toFixed(3)).join(",");
  const lons = points.map((p) => p[1].toFixed(3)).join(",");
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}` +
    `&daily=${DAILY}&past_days=${PAST_DAYS}&forecast_days=${FORECAST_DAYS}&timezone=auto`;
  const j = await getJson(url, signal);
  const arr = Array.isArray(j) ? j : [j];
  return arr.map((x: any) => toWeather(x.daily));
}

export interface Place {
  name: string;
  region: string;
  lat: number;
  lon: number;
}

export async function searchPlaces(q: string, signal?: AbortSignal): Promise<Place[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=de&format=json`;
  const j = await getJson(url, signal);
  const res: Place[] = (j.results ?? []).map((r: any) => ({
    name: r.name,
    region: [r.admin3 && r.admin3 !== r.name ? r.admin3 : r.admin2, r.admin1, r.country_code !== "DE" ? r.country : ""]
      .filter(Boolean)
      .join(", "),
    lat: r.latitude,
    lon: r.longitude,
    cc: r.country_code,
    pop: r.population ?? 0,
  }));
  // Orte in Deutschland, Österreich und der Schweiz zuerst
  const pref = (p: any) => (["DE", "AT", "CH"].includes(p.cc) ? 0 : 1);
  return res.sort((a: any, b: any) => pref(a) - pref(b) || b.pop - a.pop).map(({ name, region, lat, lon }) => ({ name, region, lat, lon }));
}

/** Ortsname zu Koordinaten (OpenStreetMap Nominatim). Fällt bei Fehler auf "Mein Standort" zurück. */
export async function reversePlace(lat: number, lon: number): Promise<Place> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}&zoom=12&accept-language=de`;
    const j = await getJson(url);
    const a = j.address ?? {};
    const name = a.village || a.town || a.city || a.municipality || a.suburb || "Mein Standort";
    const region = [a.county, a.state].filter(Boolean).join(", ");
    return { name, region, lat, lon };
  } catch {
    return { name: "Mein Standort", region: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon };
  }
}
