/**
 * Pilz-Index: transparentes Prognosemodell.
 *
 * Index (0 bis 100) = 100 × S × K × (0,25 + 0,75 × √F × T)
 *   F  Feuchte: gewichteter Regen der letzten Wochen (Kern mit Höhepunkt nach ca. 1 bis 2 Wochen)
 *   T  Temperatur: Eignung der 7-Tage-Mitteltemperatur für die Artgruppe
 *   S  Saison: Anteil der Funde im Jahresverlauf (aus GBIF-Funddaten Deutschland)
 *   K  Korrektur: Frost und Hitze
 *
 * Diese Datei hat keine Abhängigkeiten, damit sie auch im Backtest-Skript laufen kann.
 */

export interface Weather {
  time: string[]; // ISO-Datum je Tag
  rain: number[]; // mm
  tmean: number[]; // °C
  tmin: number[];
  tmax: number[];
  et0: number[]; // mm Verdunstung (FAO)
}

export interface ModelParams {
  kShape: number; // Form des Feuchte-Kerns
  kScale: number; // Skala des Feuchte-Kerns (Tage)
  kLen: number; // Länge des Rückblicks (Tage)
  r0: number; // Sättigung: mm/Tag gewichteter Netto-Regen, ab dem F gegen 1 geht
  etC: number; // Anteil der Verdunstung, der vom Regen abgezogen wird
  floor: number; // Anteil des Index, den die Saison allein trägt
}

/** Im Backtest kalibriert (GBIF-Funde 2023 bis 2025, 60 Orte in Deutschland), siehe src/data/backtest.ts */
export const DEFAULT_PARAMS: ModelParams = { kShape: 3, kScale: 3.5, kLen: 35, r0: 0.8, etC: 0.5, floor: 0.25 };

/** Temperatur-Trapez: [ab hier möglich, ab hier ideal, bis hier ideal, bis hier möglich] in °C */
export type TempWindow = [number, number, number, number];

export interface ModelSpecies {
  id: string;
  temp: TempWindow;
  frostTolerant: boolean;
  /** Funde je Monat (Jan bis Dez) */
  months: number[];
}

export function kernel(p: ModelParams): number[] {
  const k: number[] = [];
  for (let j = 0; j < p.kLen; j++) k.push(Math.pow(j, p.kShape) * Math.exp(-j / p.kScale));
  const s = k.reduce((a, b) => a + b, 0) || 1;
  return k.map((v) => v / s);
}

/** gewichteter Netto-Regen in mm/Tag am Tag i */
export function wetness(w: Weather, i: number, k: number[], p: ModelParams): number {
  let r = 0;
  for (let j = 0; j < k.length; j++) {
    const d = i - j;
    if (d < 0) break;
    const net = (w.rain[d] ?? 0) - p.etC * (w.et0[d] ?? 0);
    r += k[j] * net;
  }
  return r;
}

export function moistureFactor(w: Weather, i: number, k: number[], p: ModelParams): number {
  const r = wetness(w, i, k, p);
  return 1 - Math.exp(-Math.max(0, r) / p.r0);
}

export function mean7(w: Weather, i: number): number {
  let s = 0, n = 0;
  for (let d = Math.max(0, i - 6); d <= i; d++) {
    const v = w.tmean[d];
    if (v != null && !Number.isNaN(v)) { s += v; n++; }
  }
  return n ? s / n : NaN;
}

export function trapezoid(t: number, [a, b, c, d]: TempWindow): number {
  if (Number.isNaN(t)) return 0;
  if (t <= a || t >= d) return 0;
  if (t < b) return (t - a) / (b - a);
  if (t <= c) return 1;
  return (d - t) / (d - c);
}

export function minTmin(w: Weather, i: number, days: number): number {
  let m = Infinity;
  for (let d = Math.max(0, i - days + 1); d <= i; d++) m = Math.min(m, w.tmin[d] ?? Infinity);
  return m;
}

export function maxTmax(w: Weather, i: number, days: number): number {
  let m = -Infinity;
  for (let d = Math.max(0, i - days + 1); d <= i; d++) m = Math.max(m, w.tmax[d] ?? -Infinity);
  return m;
}

/** Frost-Faktor: Frost der letzten 14 Tage beendet die Saison der meisten Arten, Winterpilze vertragen ihn */
export function frostFactor(w: Weather, i: number, frostTolerant: boolean): number {
  if (frostTolerant) return 1;
  const m = minTmin(w, i, 14);
  if (m <= -4) return 0.03;
  if (m <= -2) return 0.08;
  if (m <= -1) return 0.4;
  if (m < 0) return 0.7;
  return 1;
}

/** Abzug für Frost (letzte 14 Tage) und Hitze (letzte 5 Tage) */
export function correction(w: Weather, i: number, frostTolerant: boolean): number {
  let k = frostFactor(w, i, frostTolerant);
  const hmax = maxTmax(w, i, 5);
  if (hmax >= 32) k *= 0.5;
  else if (hmax >= 29) k *= 0.75;
  return k;
}

/** Saison-Faktor aus Monatswerten, tageweise linear zwischen Monatsmitten interpoliert */
export function seasonFactor(months: number[], isoDate: string): number {
  const max = Math.max(...months) || 1;
  const norm = months.map((m) => m / max);
  const d = new Date(isoDate + "T12:00:00Z");
  const doy = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5;
  const pos = (doy / 365) * 12 - 0.5; // Monatsmitte = ganzzahlig
  const i0 = Math.floor(pos);
  const f = pos - i0;
  const a = norm[(i0 + 12) % 12], b = norm[(i0 + 13) % 12];
  return Math.max(0.02, a + (b - a) * f);
}

export interface Factors {
  F: number;
  T: number;
  S: number;
  K: number;
  wet: number; // mm/Tag gewichtet
  t7: number;
  index: number;
}

export function speciesFactors(sp: ModelSpecies, w: Weather, i: number, k: number[], p: ModelParams): Factors {
  const F = moistureFactor(w, i, k, p);
  const t7 = mean7(w, i);
  const T = trapezoid(t7, sp.temp);
  const S = seasonFactor(sp.months, w.time[i]);
  const K = correction(w, i, sp.frostTolerant);
  const W = Math.sqrt(F) * T;
  return { F, T, S, K, wet: wetness(w, i, k, p), t7, index: 100 * S * K * (p.floor + (1 - p.floor) * W) };
}

/** Wahrscheinlichkeits-Rang (AUC) mit Mann-Whitney */
export function auc(pos: number[], neg: number[]): number {
  const all = pos.map((v) => [v, 1] as [number, number]).concat(neg.map((v) => [v, 0] as [number, number]));
  all.sort((a, b) => a[0] - b[0]);
  let rank = 1, sumPos = 0;
  for (let i = 0; i < all.length; ) {
    let j = i;
    while (j < all.length && all[j][0] === all[i][0]) j++;
    const r = (rank + rank + (j - i) - 1) / 2;
    for (let q = i; q < j; q++) if (all[q][1] === 1) sumPos += r;
    rank += j - i;
    i = j;
  }
  const nP = pos.length, nN = neg.length;
  return nP && nN ? (sumPos - (nP * (nP + 1)) / 2) / (nP * nN) : NaN;
}
