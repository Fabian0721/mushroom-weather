import type { Wald } from "../model/standort";

interface Raw { stepLat: number; stepLon: number; row0: number; col0: number; rows: number; cols: number; nadel: number[]; laub: number[]; quelle: string }

export interface WaldData {
  quelle: string;
  /** Wald in einem Rechteck um einen Punkt, gemittelt über die Zellen des Feinrasters */
  at(lat: number, lon: number, spanLat: number, spanLon: number): Wald | null;
}

let cached: Promise<WaldData | null> | null = null;

/** Wald je Kartenzelle aus Copernicus Global Land Cover (siehe scripts/fetch-forest.mjs) */
export function loadWald(): Promise<WaldData | null> {
  cached ??= fetch("./data/wald.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: Raw | null) => {
      if (!j?.nadel) return null;
      const at = (lat: number, lon: number, spanLat: number, spanLon: number): Wald | null => {
        const ra = Math.round((lat - spanLat / 2) / j.stepLat + 0.5) - j.row0, rb = Math.round((lat + spanLat / 2) / j.stepLat - 0.5) - j.row0;
        const ca = Math.round((lon - spanLon / 2) / j.stepLon + 0.5) - j.col0, cb = Math.round((lon + spanLon / 2) / j.stepLon - 0.5) - j.col0;
        let n = 0, nadel = 0, laub = 0;
        for (let r = Math.max(0, ra); r <= Math.min(j.rows - 1, rb); r++)
          for (let c = Math.max(0, ca); c <= Math.min(j.cols - 1, cb); c++) { n++; nadel += j.nadel[r * j.cols + c]; laub += j.laub[r * j.cols + c]; }
        return n ? { nadel: nadel / n / 100, laub: laub / n / 100 } : null;
      };
      return { quelle: j.quelle, at };
    })
    .catch(() => null);
  return cached;
}
