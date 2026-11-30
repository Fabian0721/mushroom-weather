/**
 * Pilz-Index, Modell v2: transparentes Prognosemodell.
 *
 * Index (0 bis 100) = 100 × S × K × (floor + (1 − floor) × M × T)
 *   M  Feuchte. Bodenpilze: Regen der letzten Wochen (Kern mit Höhepunkt nach 1 bis 2 Wochen). Die Bodenfeuchte des
 *      Wettermodells kann beigemischt werden (soilW), brachte im Backtest aber nichts. Holzpilze: Luftfeuchte der letzten 14 Tage.
 *   T  Temperatur: Eignung der 14-Tage-Mitteltemperatur für die Art
 *   S  Saison: Anteil der Funde im Jahresverlauf (aus GBIF-Funddaten Deutschland)
 *   K  Frost (je Artgruppe gestuft) und Hitze
 *
 * Diese Datei hat keine Abhängigkeiten, damit sie auch im Backtest-Skript läuft.
 */

export interface Weather {
  time: string[]; // ISO-Datum je Tag
  rain: number[]; // mm
  tmean: number[]; // °C
  tmin: number[];
  tmax: number[];
  et0: number[]; // mm Verdunstung (FAO)
  rh?: number[]; // % mittlere Luftfeuchte
  soil?: number[]; // m³/m³ Bodenfeuchte 0 bis 7 cm
}

export interface ModelParams {
  kShape: number; // Form des Feuchte-Kerns
  kScale: number; // Skala des Feuchte-Kerns (Tage)
  kLen: number; // Länge des Rückblicks (Tage)
  r0: number; // Sättigung: mm/Tag gewichteter Netto-Regen, ab dem F gegen 1 geht
  etC: number; // Anteil der Verdunstung, der vom Regen abgezogen wird
  floor: number; // Anteil des Index, den die Saison allein trägt
  tDays: number; // Mittelungszeitraum Temperatur
  hDays: number; // Mittelungszeitraum Luftfeuchte
  h0: number; // Luftfeuchte, ab der Holzpilze wachsen (%)
  hRange: number; // Spanne bis zum vollen Wert (%)
  soilW: number; // Gewicht der Bodenfeuchte bei Bodenpilzen (0 = nur Regen). Im Backtest ohne messbaren Gewinn, deshalb 0.
  soilDays: number;
  soil0: number; // m³/m³
  soilRange: number;
}

/** Im Backtest kalibriert, siehe src/data/backtest.ts und scripts/backtest/ */
export const DEFAULT_PARAMS: ModelParams = {
  kShape: 3, kScale: 3.5, kLen: 35, r0: 0.8, etC: 0.5, floor: 0.1, tDays: 14, hDays: 14, h0: 70, hRange: 20,
  soilW: 0, soilDays: 21, soil0: 0.3, soilRange: 0.1,
};

/** Temperatur-Trapez: [ab hier möglich, ab hier ideal, bis hier ideal, bis hier möglich] in °C */
export type TempWindow = [number, number, number, number];

/** keiner: Winterpilze. fruehjahr: Morcheln. spaet: Spätherbst-Arten. herbst: alle übrigen. */
export type FrostClass = "keiner" | "fruehjahr" | "spaet" | "herbst";

export interface ModelSpecies {
  id: string;
  temp: TempWindow;
  growsOn: "boden" | "holz";
  frost: FrostClass;
  /** Funde je Monat (Jan bis Dez) */
  months: number[];
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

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

export function meanOver(a: number[] | undefined, i: number, days: number): number {
  if (!a) return NaN;
  let s = 0, n = 0;
  for (let d = Math.max(0, i - days + 1); d <= i; d++) {
    const v = a[d];
    if (v != null && !Number.isNaN(v)) { s += v; n++; }
  }
  return n ? s / n : NaN;
}

export const mean7 = (w: Weather, i: number) => meanOver(w.tmean, i, 7);

/** Luftfeuchte-Faktor (0 bis 1), NaN wenn keine Daten */
export function humidityFactor(w: Weather, i: number, p: ModelParams): number {
  const h = meanOver(w.rh, i, p.hDays);
  return Number.isNaN(h) ? NaN : clamp01((h - p.h0) / p.hRange);
}

/** Bodenfeuchte-Faktor (0 bis 1), NaN wenn keine Daten */
export function soilFactor(w: Weather, i: number, p: ModelParams): number {
  const s = meanOver(w.soil, i, p.soilDays);
  return Number.isNaN(s) ? NaN : clamp01((s - p.soil0) / p.soilRange);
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
  for (let d = Math.max(0, i - days + 1); d <= i; d++) { const v = w.tmin[d]; if (v != null && v < m) m = v; }
  return m;
}

export function maxTmax(w: Weather, i: number, days: number): number {
  let m = -Infinity;
  for (let d = Math.max(0, i - days + 1); d <= i; d++) { const v = w.tmax[d]; if (v != null && v > m) m = v; }
  return m;
}

/** Frost-Faktor aus dem tiefsten Wert der letzten 14 Tage, gestuft je Artgruppe */
export function frostFactor(w: Weather, i: number, cls: FrostClass): number {
  if (cls === "keiner") return 1;
  const m = minTmin(w, i, 14);
  if (cls === "fruehjahr") return m <= -4 ? 0.3 : m <= -2 ? 0.5 : 1;
  if (cls === "spaet") return m <= -4 ? 0.5 : m <= -2 ? 0.7 : 1;
  return m <= -4 ? 0.2 : m <= -2 ? 0.4 : m < 0 ? 0.8 : 1;
}

/** Abzug für Frost (letzte 14 Tage) und Hitze (letzte 5 Tage) */
export function correction(w: Weather, i: number, cls: FrostClass): number {
  let k = frostFactor(w, i, cls);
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
  F: number; // Regen-Feuchte 0 bis 1
  H: number; // Luftfeuchte-Faktor (NaN ohne Daten)
  B: number; // Bodenfeuchte-Faktor (NaN ohne Daten)
  M: number; // wirksame Feuchte der Art
  T: number;
  S: number;
  K: number;
  wet: number; // mm/Tag gewichtet
  tMean: number; // Mitteltemperatur über tDays
  index: number;
}

export function speciesFactors(sp: ModelSpecies, w: Weather, i: number, k: number[], p: ModelParams): Factors {
  const F = moistureFactor(w, i, k, p);
  const H = humidityFactor(w, i, p);
  const B = soilFactor(w, i, p);
  const rainM = Math.sqrt(F);
  let M: number;
  if (sp.growsOn === "holz") M = Number.isNaN(H) ? rainM : H;
  else M = p.soilW > 0 && !Number.isNaN(B) ? (1 - p.soilW) * rainM + p.soilW * B : rainM;
  const tMean = meanOver(w.tmean, i, p.tDays);
  const T = trapezoid(tMean, sp.temp);
  const S = seasonFactor(sp.months, w.time[i]);
  const K = correction(w, i, sp.frost);
  return { F, H, B, M, T, S, K, wet: wetness(w, i, k, p), tMean, index: 100 * S * K * (p.floor + (1 - p.floor) * M * T) };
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
