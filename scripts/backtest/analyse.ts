// Schritt 3 des Backtests: Modell v1 (alt) gegen v2 und v2 mit Bodenfeuchte vergleichen.
// Fundtage gegen Kontrolltage am selben Ort. "saison": gleicher Kalendertag ±10 in anderen Jahren. "jahr": Zufallstage.
// Fenster und Bodenfeuchte-Parameter werden auf der einen Hälfte der Orte bestimmt und auf der anderen geprüft.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { SPECIES } from "../../src/data/species";
import { DEFAULT_PARAMS, auc, kernel, maxTmax, meanOver, minTmin, moistureFactor, seasonFactor, speciesFactors, trapezoid, type ModelParams, type TempWindow, type Weather } from "../../src/model/core";

let seed = 20261129;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

const occ: { sp: string; date: string; cell: string }[] = JSON.parse(readFileSync("bt/occ.json", "utf8"));
const W: Record<string, Weather> = {};
for (const f of readdirSync("bt").filter((f) => f.startsWith("wetter-"))) {
  const j = JSON.parse(readFileSync("bt/" + f, "utf8"));
  for (const [cell, o] of Object.entries<any>(j)) {
    const t0 = Date.parse(o.time0 + "T12:00:00Z");
    const time = Array.from({ length: o.n }, (_, i) => new Date(t0 + i * 864e5).toISOString().slice(0, 10));
    const sc = (a: (number | null)[], s: number) => a.map((v) => (v == null ? NaN : v / s));
    W[cell] = { time, rain: sc(o.rain, 10).map((v) => (Number.isNaN(v) ? 0 : v)), tmean: sc(o.tmean, 10), tmin: sc(o.tmin, 10), tmax: sc(o.tmax, 10), et0: sc(o.et0, 100).map((v) => (Number.isNaN(v) ? 0 : v)), rh: sc(o.rh, 1), soil: sc(o.soil, 1000) };
  }
}
const cells = Object.keys(W).sort();
const idx: Record<string, Map<string, number>> = {};
for (const c of cells) idx[c] = new Map(W[c].time.map((t, i) => [t, i]));
const half: Record<string, "train" | "test"> = {};
cells.forEach((c, i) => (half[c] = i % 2 ? "test" : "train"));

interface Ev { sp: string; cell: string; i: number; pos: boolean; kind: "fund" | "saison" | "jahr" }
const ev: Ev[] = [];
const MIN_I = 50;
for (const o of occ) {
  const w = W[o.cell];
  if (!w) continue;
  const i = idx[o.cell].get(o.date);
  if (i == null || i < MIN_I) continue;
  ev.push({ sp: o.sp, cell: o.cell, i, pos: true, kind: "fund" });
  const y = Number(o.date.slice(0, 4));
  for (const y2 of [2022, 2023, 2024, 2025]) {
    if (y2 === y) continue;
    for (let n = 0; n < 2; n++) {
      const d = new Date(Date.parse(y2 + o.date.slice(4) + "T12:00:00Z") + Math.round((rnd() * 20 - 10)) * 864e5).toISOString().slice(0, 10);
      const k = idx[o.cell].get(d);
      if (k != null && k >= MIN_I) ev.push({ sp: o.sp, cell: o.cell, i: k, pos: false, kind: "saison" });
    }
  }
  for (let n = 0; n < 4; n++) ev.push({ sp: o.sp, cell: o.cell, i: MIN_I + Math.floor(rnd() * (w.time.length - MIN_I)), pos: false, kind: "jahr" });
}
const byId = Object.fromEntries(SPECIES.map((s) => [s.id, s]));
const K = kernel(DEFAULT_PARAMS);

// Modell v1, wie es bis November 2026 in der App lief
function v1(sp: (typeof SPECIES)[number], w: Weather, i: number): number {
  const F = moistureFactor(w, i, K, DEFAULT_PARAMS);
  const T = trapezoid(meanOver(w.tmean, i, 7), sp.tempGroup);
  const S = seasonFactor(sp.months, w.time[i]);
  let k = 1;
  if (!sp.frostTolerant) { const m = minTmin(w, i, 14); k = m <= -4 ? 0.03 : m <= -2 ? 0.08 : m <= -1 ? 0.4 : m < 0 ? 0.7 : 1; }
  const h = maxTmax(w, i, 5);
  if (h >= 32) k *= 0.5; else if (h >= 29) k *= 0.75;
  return 100 * S * k * (0.25 + 0.75 * Math.sqrt(F) * T);
}

const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
const r1 = (v: number) => Math.round(v * 10) / 10;
function windows(filter: (e: Ev) => boolean): Record<string, TempWindow> {
  const out: Record<string, TempWindow> = {};
  for (const s of SPECIES) {
    const t = ev.filter((e) => e.pos && e.sp === s.id && filter(e)).map((e) => meanOver(W[e.cell].tmean, e.i, 14)).filter((v) => !Number.isNaN(v));
    if (t.length >= 40) out[s.id] = [r1(q(t, 0.1) - 3), r1(q(t, 0.25)), r1(q(t, 0.75)), r1(q(t, 0.9) + 3)];
  }
  return out;
}

type Score = (e: Ev) => number;
/** AUC je Art und nach Funden gewichtetes Mittel */
function evaluate(score: Score, kind: "saison" | "jahr", filter: (e: Ev) => boolean, only?: (id: string) => boolean) {
  const per: Record<string, { auc: number; n: number }> = {};
  let sum = 0, n = 0;
  for (const s of SPECIES) {
    if (only && !only(s.id)) continue;
    const pos = ev.filter((e) => e.sp === s.id && e.pos && filter(e)).map(score);
    const neg = ev.filter((e) => e.sp === s.id && e.kind === kind && filter(e)).map(score);
    if (pos.length < 15 || neg.length < 15) continue;
    const a = auc(pos, neg);
    per[s.id] = { auc: Math.round(a * 1000) / 1000, n: pos.length };
    sum += a * pos.length; n += pos.length;
  }
  return { auc: n ? Math.round((sum / n) * 1000) / 1000 : NaN, n, per };
}

const v2score = (p: ModelParams, win: Record<string, TempWindow>): Score => (e) => {
  const s = byId[e.sp];
  return speciesFactors({ ...s, temp: win[s.id] ?? s.tempGroup }, W[e.cell], e.i, K, p).index;
};
const v1score: Score = (e) => v1(byId[e.sp], W[e.cell], e.i);
const train = (e: Ev) => half[e.cell] === "train", test = (e: Ev) => half[e.cell] === "test", all = () => true;
const boden = (id: string) => byId[id].growsOn === "boden";

const winTrain = windows(train), winAll = windows(all);

// Bodenfeuchte: erst allein, dann als Anteil der Feuchte im Modell
const soilAlone: Record<string, number> = {};
for (const d of [3, 7, 14, 21, 28]) soilAlone[`${d} Tage`] = evaluate((e) => meanOver(W[e.cell].soil, e.i, d), "saison", all, boden).auc;
const rhAlone = evaluate((e) => meanOver(W[e.cell].rh, e.i, 14), "saison", all, (id) => !boden(id)).auc;
const rainAlone = evaluate((e) => moistureFactor(W[e.cell], e.i, K, DEFAULT_PARAMS), "saison", all, boden).auc;
const NO_SOIL = { ...DEFAULT_PARAMS, soilW: 0 };
let best = { auc: evaluate(v2score(NO_SOIL, winTrain), "saison", train, boden).auc, p: NO_SOIL };
const base = best.auc;
const grid: { soilW: number; soilDays: number; soil0: number; soilRange: number; auc: number }[] = [];
for (const soilW of [0.25, 0.5, 0.75, 1]) for (const soilDays of [7, 14, 21]) for (const soil0 of [0.15, 0.2, 0.25, 0.3]) for (const soilRange of [0.1, 0.15, 0.2]) {
  const p = { ...DEFAULT_PARAMS, soilW, soilDays, soil0, soilRange };
  const a = evaluate(v2score(p, winTrain), "saison", train, boden).auc;
  grid.push({ soilW, soilDays, soil0, soilRange, auc: a });
  if (a > best.auc) best = { auc: a, p };
}
grid.sort((a, b) => b.auc - a.auc);

const models: Record<string, Score> = { v1: v1score, v2: v2score(NO_SOIL, winTrain), v2boden: v2score(best.p, winTrain) };
const res: any = {
  datum: new Date().toISOString().slice(0, 10),
  orte: cells.length, funde: ev.filter((e) => e.pos).length, kontrollen: ev.filter((e) => !e.pos).length,
  arten: SPECIES.filter((s) => ev.some((e) => e.pos && e.sp === s.id)).length,
  zeitraum: [W[cells[0]].time[MIN_I], W[cells[0]].time.at(-1)],
  fenster: winAll, fensterTrain: winTrain,
  bodenfeuchte: { allein: soilAlone, regenAllein: rainAlone, luftfeuchteHolz: rhAlone, trainOhne: base, trainBeste: best.auc, parameter: { soilW: best.p.soilW, soilDays: best.p.soilDays, soil0: best.p.soil0, soilRange: best.p.soilRange }, top: grid.slice(0, 8) },
  modelle: {},
};
for (const [name, sc] of Object.entries(models)) {
  res.modelle[name] = {
    saisonTest: evaluate(sc, "saison", test), saisonAlle: evaluate(sc, "saison", all), jahrTest: evaluate(sc, "jahr", test), jahrAlle: evaluate(sc, "jahr", all),
    bodenTest: evaluate(sc, "saison", test, boden).auc, holzTest: evaluate(sc, "saison", test, (id) => !boden(id)).auc,
  };
}
// Unsicherheit: Orte der Testhälfte mit Zurücklegen ziehen
const testCells = cells.filter((c) => half[c] === "test");
const pre = ev.filter(test).map((e) => ({ e, s: Object.fromEntries(Object.entries(models).map(([n, f]) => [n, f(e)])) as Record<string, number> }));
function boot(a: string, b: string): [number, number] {
  const d: number[] = [];
  for (let it = 0; it < 300; it++) {
    const cnt: Record<string, number> = {};
    for (let n = 0; n < testCells.length; n++) { const c = testCells[Math.floor(rnd() * testCells.length)]; cnt[c] = (cnt[c] ?? 0) + 1; }
    let sa = 0, sb = 0, nn = 0;
    for (const s of SPECIES) {
      const pa: number[] = [], na: number[] = [], pb: number[] = [], nb: number[] = [];
      for (const x of pre) {
        if (x.e.sp !== s.id || (!x.e.pos && x.e.kind !== "saison")) continue;
        for (let r = cnt[x.e.cell] ?? 0; r > 0; r--) { (x.e.pos ? pa : na).push(x.s[a]); (x.e.pos ? pb : nb).push(x.s[b]); }
      }
      if (pa.length < 15 || na.length < 15) continue;
      sa += auc(pa, na) * pa.length; sb += auc(pb, nb) * pa.length; nn += pa.length;
    }
    if (nn) d.push((sb - sa) / nn);
  }
  return [Math.round(q(d, 0.025) * 1000) / 1000, Math.round(q(d, 0.975) * 1000) / 1000];
}
res.gewinn95 = { "v1→v2": boot("v1", "v2"), "v2→v2boden": boot("v2", "v2boden"), "v1→v2boden": boot("v1", "v2boden") };
// Frost: Tage mit Frost unter der Schwelle in den 14 Tagen davor, Funde gegen Saison-Kontrollen
res.frost = {};
for (const s of SPECIES) {
  const f = (e: Ev) => (minTmin(W[e.cell], e.i, 14) <= -2 ? 1 : 0);
  const pos = ev.filter((e) => e.sp === s.id && e.pos), neg = ev.filter((e) => e.sp === s.id && e.kind === "saison");
  if (pos.length >= 15) res.frost[s.id] = [pos.map(f).reduce((a: number, b) => a + b, 0), pos.length, neg.map(f).reduce((a: number, b) => a + b, 0), neg.length];
}
res.frostKlassen = {};
for (const cls of ["herbst", "spaet", "fruehjahr", "keiner"]) for (const th of [0, -2, -4]) {
  const of = (pos: boolean) => ev.filter((e) => byId[e.sp].frost === cls && (pos ? e.pos : e.kind === "saison"));
  const hit = (l: Ev[]) => l.filter((e) => minTmin(W[e.cell], e.i, 14) <= th).length;
  const p = of(true), n = of(false);
  res.frostKlassen[`${cls} ${th}`] = [hit(p), p.length, hit(n), n.length, Math.round((hit(p) / p.length / (hit(n) / n.length)) * 100) / 100];
}

// Bausteine einzeln, kreuzvalidiert: Fenster aus der jeweils anderen Hälfte der Orte
interface Opt { tDays: number; win: "gruppe" | "art"; floor: number; holz: "regen" | "luft" | "max" | "mittel"; frost: "v1" | "v2" | "ohne"; soilW?: number }
const winTest = windows(test);
function variant(o: Opt): Score {
  return (e) => {
    const s = byId[e.sp], w = W[e.cell], i = e.i;
    const win = o.win === "gruppe" ? s.tempGroup : (half[e.cell] === "test" ? winTrain : winTest)[s.id] ?? s.tempGroup;
    const p = { ...best.p, soilW: o.soilW ?? 0 };
    const f = speciesFactors({ ...s, temp: win, frost: o.frost === "ohne" ? "keiner" : s.frost }, w, i, K, p);
    const T = trapezoid(meanOver(w.tmean, i, o.tDays), win);
    const rain = Math.sqrt(f.F);
    let M = f.M;
    if (s.growsOn === "holz") M = o.holz === "regen" || Number.isNaN(f.H) ? rain : o.holz === "luft" ? f.H : o.holz === "max" ? Math.max(rain, f.H) : (rain + f.H) / 2;
    let k = f.K;
    if (o.frost === "v1" && !s.frostTolerant) { const m = minTmin(w, i, 14); k = (m <= -4 ? 0.03 : m <= -2 ? 0.08 : m <= -1 ? 0.4 : m < 0 ? 0.7 : 1) * (maxTmax(w, i, 5) >= 32 ? 0.5 : maxTmax(w, i, 5) >= 29 ? 0.75 : 1); }
    return 100 * f.S * k * (o.floor + (1 - o.floor) * M * T);
  };
}
const V: Record<string, Opt> = {
  "v1": { tDays: 7, win: "gruppe", floor: 0.25, holz: "regen", frost: "v1" },
  "v1 + T14": { tDays: 14, win: "gruppe", floor: 0.25, holz: "regen", frost: "v1" },
  "v1 + Fenster je Art (T14)": { tDays: 14, win: "art", floor: 0.25, holz: "regen", frost: "v1" },
  "+ Sockel 0,1": { tDays: 14, win: "art", floor: 0.1, holz: "regen", frost: "v1" },
  "+ Frost gestuft": { tDays: 14, win: "art", floor: 0.1, holz: "regen", frost: "v2" },
  "+ ohne Frost": { tDays: 14, win: "art", floor: 0.1, holz: "regen", frost: "ohne" },
  "+ Holz Luftfeuchte (v2)": { tDays: 14, win: "art", floor: 0.1, holz: "luft", frost: "v2" },
  "+ Holz Maximum": { tDays: 14, win: "art", floor: 0.1, holz: "max", frost: "v2" },
  "+ Holz Mittel": { tDays: 14, win: "art", floor: 0.1, holz: "mittel", frost: "v2" },
  "final": { tDays: 14, win: "art", floor: 0.1, holz: "luft", frost: "v2", soilW: best.p.soilW },
  "Holz Regen + Bodenfeuchte": { tDays: 14, win: "art", floor: 0.1, holz: "regen", frost: "v2", soilW: best.p.soilW },
  "Holz Mittel + Bodenfeuchte": { tDays: 14, win: "art", floor: 0.1, holz: "mittel", frost: "v2", soilW: best.p.soilW },
};
res.bausteine = {};
for (const [name, o] of Object.entries(V)) {
  const sc = variant(o);
  const a = evaluate(sc, "saison", all);
  res.bausteine[name] = { saison: a.auc, boden: evaluate(sc, "saison", all, boden).auc, holz: evaluate(sc, "saison", all, (id) => !boden(id)).auc, jahr: evaluate(sc, "jahr", all).auc, perJahr: Object.fromEntries(Object.entries(evaluate(sc, "jahr", all).per).map(([k, v]) => [k, v.auc])), n: Object.fromEntries(Object.entries(a.per).map(([k, v]) => [k, v.n])), per: Object.fromEntries(Object.entries(a.per).map(([k, v]) => [k, v.auc])) };
}
{
  const A = variant(V["v1"]), B = variant(V["final"]);
  const sc = ev.filter((e) => e.pos || e.kind === "saison").map((e) => ({ e, a: A(e), b: B(e) }));
  const d: number[] = [];
  for (let it = 0; it < 300; it++) {
    const cnt: Record<string, number> = {};
    for (let n = 0; n < cells.length; n++) { const c = cells[Math.floor(rnd() * cells.length)]; cnt[c] = (cnt[c] ?? 0) + 1; }
    let sa = 0, sb = 0, nn = 0;
    for (const s of SPECIES) {
      const pa: number[] = [], na: number[] = [], pb: number[] = [], nb: number[] = [];
      for (const x of sc) { if (x.e.sp !== s.id) continue; for (let r = cnt[x.e.cell] ?? 0; r > 0; r--) { (x.e.pos ? pa : na).push(x.a); (x.e.pos ? pb : nb).push(x.b); } }
      if (pa.length < 15 || na.length < 15) continue;
      sa += auc(pa, na) * pa.length; sb += auc(pb, nb) * pa.length; nn += pa.length;
    }
    if (nn) d.push((sb - sa) / nn);
  }
  res.gewinnFinal95 = [Math.round(q(d, 0.025) * 1000) / 1000, Math.round(q(d, 0.975) * 1000) / 1000];
}
res.holzArten = {};
for (const s of SPECIES.filter((x) => x.growsOn === "holz")) {
  const one = (id: string) => id === s.id;
  res.holzArten[s.id] = { regen: evaluate((e) => moistureFactor(W[e.cell], e.i, K, DEFAULT_PARAMS), "saison", all, one).auc, luft14: evaluate((e) => meanOver(W[e.cell].rh, e.i, 14), "saison", all, one).auc, luft7: evaluate((e) => meanOver(W[e.cell].rh, e.i, 7), "saison", all, one).auc };
}
writeFileSync("bt/ergebnis.json", JSON.stringify(res, null, 1));
console.log("ERGEBNIS " + JSON.stringify(res));
