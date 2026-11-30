import type { Weather } from "../model/core";

export interface GermanyData {
  generated: string;
  stepLat: number;
  stepLon: number;
  points: [number, number][];
  weather: Weather[];
}

let cached: Promise<GermanyData | null> | null = null;

/** Nachts vorberechnetes Wetter für ganz Deutschland (siehe scripts/fetch-germany.mjs) */
export function loadGermany(): Promise<GermanyData | null> {
  cached ??= fetch("./data/germany.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      if (!j?.points) return null;
      const dec = (a: (number | null)[], nan: boolean, scale = 10) => a.map((v) => (v == null ? (nan ? NaN : 0) : v / scale));
      const weather: Weather[] = j.points.map((_: unknown, n: number) => ({
        time: j.time,
        rain: dec(j.rain[n], false),
        tmean: dec(j.tmean[n], true),
        tmin: dec(j.tmin[n], true),
        tmax: dec(j.tmax[n], true),
        et0: dec(j.et0[n], false),
        rh: j.rh ? dec(j.rh[n], true, 1) : undefined,
        soil: j.soil ? dec(j.soil[n], true, 1000) : undefined,
      }));
      return { generated: j.generated, stepLat: j.stepLat, stepLon: j.stepLon, points: j.points, weather };
    })
    .catch(() => null);
  return cached;
}
