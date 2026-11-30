import { DEFAULT_PARAMS, kernel, meanOver, speciesFactors, minTmin, seasonFactor, type Factors, type ModelParams, type Weather } from "./core";
import { standortFactor, type Wald } from "./standort";
import { ACTIVITY_MONTHS, SPECIES, type Species } from "../data/species";

export const HORIZON = 14; // Tage ab heute
export const RELIABLE_DAYS = 7; // danach ist die Wettervorhersage unsicher

export interface SpeciesDay {
  species: Species;
  f: Factors;
}

export interface DayForecast {
  i: number; // Index in den Wetterdaten
  date: string;
  offset: number; // 0 = heute
  index: number; // Gesamt-Index 0 bis 100
  ranked: SpeciesDay[]; // Arten absteigend nach Index
  frost: number; // tiefstes Minimum der letzten 14 Tage
}

export interface Forecast {
  days: DayForecast[];
  todayIdx: number;
  weather: Weather;
}

export function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Wie viel insgesamt wächst (0 bis 1): im Oktober viel, im Winter wenig */
export function activity(iso: string): number {
  return Math.sqrt(seasonFactor(ACTIVITY_MONTHS, iso));
}

/** Gesamt-Index: Mittel der drei aussichtsreichsten Arten, gewichtet mit der allgemeinen Pilzsaison */
export function overall(ranked: SpeciesDay[], iso?: string): number {
  const top = ranked.slice(0, 3).map((r) => r.f.index);
  const mean = top.length ? top.reduce((a, b) => a + b, 0) / top.length : 0;
  return iso ? mean * (0.4 + 0.6 * activity(iso)) : mean;
}

export function computeForecast(w: Weather, today = localToday(), p: ModelParams = DEFAULT_PARAMS, species = SPECIES): Forecast {
  let todayIdx = w.time.indexOf(today);
  if (todayIdx < 0) todayIdx = Math.min(45, w.time.length - 1);
  const k = kernel(p);
  const days: DayForecast[] = [];
  for (let o = 0; o < HORIZON && todayIdx + o < w.time.length; o++) {
    const i = todayIdx + o;
    const ranked = species
      .map((s) => ({ species: s, f: speciesFactors(s, w, i, k, p) }))
      .sort((a, b) => b.f.index - a.f.index);
    days.push({ i, date: w.time[i], offset: o, index: overall(ranked, w.time[i]), ranked, frost: minTmin(w, i, 14) });
  }
  return { days, todayIdx, weather: w };
}

/** Index für einen einzelnen Tag ohne Artenliste (für die Karte) */
export function overallAt(w: Weather, i: number, p: ModelParams = DEFAULT_PARAMS): number {
  const k = kernel(p);
  const ranked = SPECIES.map((s) => ({ species: s, f: speciesFactors(s, w, i, k, p) })).sort((a, b) => b.f.index - a.f.index);
  return overall(ranked, w.time[i]);
}

export type Level = 0 | 1 | 2 | 3 | 4;

export function level(index: number): Level {
  if (index >= 65) return 4;
  if (index >= 45) return 3;
  if (index >= 25) return 2;
  if (index >= 10) return 1;
  return 0;
}

export const LEVEL_LABEL: Record<Level, string> = {
  4: "Sehr gut",
  3: "Gut",
  2: "Mäßig",
  1: "Wenig",
  0: "Kaum Chancen",
};

export const LEVEL_HEADLINE: Record<Level, string> = {
  4: "Beste Bedingungen für Pilze",
  3: "Gute Pilztage",
  2: "Es wächst etwas",
  1: "Eher ruhig im Wald",
  0: "Kaum Pilze zu erwarten",
};

const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const WD_LONG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const MON = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

const asDate = (iso: string) => new Date(iso + "T12:00:00");
export const weekdayShort = (iso: string) => WD[asDate(iso).getDay()];
export const weekdayLong = (iso: string) => WD_LONG[asDate(iso).getDay()];
export const dayNum = (iso: string) => asDate(iso).getDate();
export const dateLong = (iso: string) => `${asDate(iso).getDate()}. ${MON[asDate(iso).getMonth()]}`;
export const monthName = (m: number) => MON[m];

export function dayLabel(d: { offset: number; date: string }): string {
  if (d.offset === 0) return "Heute";
  if (d.offset === 1) return "Morgen";
  return weekdayLong(d.date);
}

/** Bestes Zeitfenster der nächsten 7 Tage */
export function bestWindow(days: DayForecast[]): { from: DayForecast; to: DayForecast } | null {
  const near = days.slice(0, RELIABLE_DAYS + 1);
  if (!near.length) return null;
  const max = Math.max(...near.map((d) => d.index));
  if (max < 10) return null;
  const peak = near.findIndex((d) => d.index === max);
  let a = peak, b = peak;
  while (a > 0 && near[a - 1].index >= max * 0.85) a--;
  while (b < near.length - 1 && near[b + 1].index >= max * 0.85) b++;
  return { from: near[a], to: near[b] };
}

export function windowText(win: { from: DayForecast; to: DayForecast }): string {
  const f = win.from, t = win.to;
  const name = (d: DayForecast) => (d.offset === 0 ? "heute" : d.offset === 1 ? "morgen" : `${weekdayLong(d.date)}, ${dateLong(d.date)}`);
  if (f.i === t.i) return name(f);
  return `${name(f)} bis ${t.offset === 1 ? "morgen" : `${weekdayLong(t.date)}, ${dateLong(t.date)}`}`;
}

export interface Reason {
  key: "feuchte" | "luft" | "temperatur" | "frost" | "saison";
  title: string;
  value: number; // 0 bis 1, für den Balken
  text: string;
  tone: "gut" | "mittel" | "bremst";
}

/** Größter Regen-Zeitraum der letzten 3 Wochen */
export function rainSpell(w: Weather, i: number): { from: string; to: string; mm: number } | null {
  let best: { from: string; to: string; mm: number } | null = null;
  let cur: { a: number; mm: number } | null = null;
  for (let d = Math.max(0, i - 21); d <= i; d++) {
    if (w.rain[d] >= 1) {
      if (!cur) cur = { a: d, mm: 0 };
      cur.mm += w.rain[d];
    }
    if ((w.rain[d] < 1 || d === i) && cur) {
      const end = w.rain[d] >= 1 ? d : d - 1;
      if (!best || cur.mm > best.mm) best = { from: w.time[cur.a], to: w.time[end], mm: cur.mm };
      cur = null;
    }
  }
  return best && best.mm >= 5 ? best : null;
}

export function sumRain(w: Weather, i: number, days: number): number {
  let s = 0;
  for (let d = Math.max(0, i - days + 1); d <= i; d++) s += w.rain[d] || 0;
  return s;
}

const fmt = (n: number) => n.toLocaleString("de-DE", { maximumFractionDigits: 0 });
const fmt1 = (n: number) => n.toLocaleString("de-DE", { maximumFractionDigits: 1, minimumFractionDigits: 0 });

export function reasons(day: DayForecast, w: Weather): Reason[] {
  const top = day.ranked[0];
  const f = top.f;
  const out: Reason[] = [];
  const spell = rainSpell(w, day.i);
  const r21 = sumRain(w, day.i, 21);
  const spellTxt = spell
    ? spell.from === spell.to
      ? `Am ${dateLong(spell.from)} fielen ${fmt(spell.mm)} mm Regen.`
      : `Vom ${dateLong(spell.from)} bis ${dateLong(spell.to)} fielen ${fmt(spell.mm)} mm Regen.`
    : `In den letzten drei Wochen fielen nur ${fmt(r21)} mm Regen.`;
  // Feuchte für Bodenpilze: beste Bodenart des Tages, sonst die Werte der Spitzenart
  const ground = day.ranked.find((r) => r.species.growsOn === "boden")?.f ?? f;
  const soil = meanOver(w.soil, day.i, 7);
  out.push({
    key: "feuchte",
    title: "Bodenfeuchte",
    value: ground.M,
    tone: ground.M >= 0.75 ? "gut" : ground.M >= 0.55 ? "mittel" : "bremst",
    text:
      (ground.M >= 0.75 ? "Der Waldboden ist gut durchfeuchtet. " : ground.M >= 0.55 ? "Der Boden ist mäßig feucht. " : "Es ist zu trocken für viele Pilze. ") +
      spellTxt +
      " Pilze reagieren darauf mit etwa ein bis zwei Wochen Verzögerung." +
      (Number.isNaN(soil) ? "" : ` Wassergehalt im Oberboden laut Wettermodell: ${fmt(soil * 100)} %.`),
  });
  const wood = day.ranked.slice(0, 5).find((r) => r.species.growsOn === "holz");
  if (wood && !Number.isNaN(wood.f.H)) {
    const rh = meanOver(w.rh, day.i, DEFAULT_PARAMS.hDays);
    const H = wood.f.H;
    out.push({
      key: "luft",
      title: "Luftfeuchte",
      value: H,
      tone: H >= 0.6 ? "gut" : H >= 0.3 ? "mittel" : "bremst",
      text:
        `Im Mittel der letzten 14 Tage ${fmt(rh)} % Luftfeuchte. ` +
        (H >= 0.6 ? "Totholz bleibt feucht, das mögen Holzpilze wie " : H >= 0.3 ? "Das reicht mäßig für Holzpilze wie " : "Das ist zu trocken für Holzpilze wie ") +
        `${wood.species.name}. Bei Pilzen an Holz zählt die Luftfeuchte mehr als der Regen.`,
    });
  }
  const tMean = f.tMean;
  const tm = top.species.temp;
  out.push({
    key: "temperatur",
    title: "Temperatur",
    value: f.T,
    tone: f.T >= 0.7 ? "gut" : f.T >= 0.3 ? "mittel" : "bremst",
    text: `Im Mittel der letzten 14 Tage ${fmt1(tMean)} °C. ` +
      (tMean < tm[1] ? `Für ${top.species.name} und ähnliche Arten etwas zu kühl.` : tMean > tm[2] ? `Für ${top.species.name} und ähnliche Arten eher zu warm.` : "Ein gutes Wachstumsklima für die Arten der Saison."),
  });
  if (day.frost < 0) {
    out.push({
      key: "frost",
      title: "Frost",
      value: Math.max(0.1, Math.min(1, -day.frost / 6)),
      tone: "bremst",
      text: day.frost <= -2
        ? `In den letzten 14 Tagen Frost bis ${fmt1(day.frost)} °C. Röhrlinge, Parasol und die meisten Herbstpilze brechen danach stark ein. Späte Arten wie Trompetenpfifferling und Violetter Rötelritterling halten etwas länger durch, Winterpilze wie Austern-Seitling, Samtfußrübling und Judasohr stört Frost nicht.`
        : `Leichter Nachtfrost bis ${fmt1(day.frost)} °C in den letzten 14 Tagen bremst die Herbstpilze etwas. Späte Arten und Winterpilze vertragen das.`,
    });
  }
  const inSeason = day.ranked.filter((r) => r.f.S >= 0.5).map((r) => r.species.name);
  out.push({
    key: "saison",
    title: "Jahreszeit",
    value: f.S,
    tone: inSeason.length >= 3 ? "gut" : inSeason.length ? "mittel" : "bremst",
    text: inSeason.length
      ? `Gerade Saison: ${inSeason.slice(0, 4).join(", ")}${inSeason.length > 4 ? " und weitere" : ""}.`
      : "Gerade ist für die bekannten Speisepilze Nebensaison.",
  });
  return out;
}

export type SeasonState = "haupt" | "beginnt" | "endet" | "neben";

export function seasonState(s: Species, iso: string): SeasonState {
  const m = asDate(iso).getMonth();
  const max = Math.max(...s.months);
  const v = (x: number) => s.months[(x + 12) % 12] / max;
  if (v(m) >= 0.45) return "haupt";
  if (v(m) >= 0.08 && v(m + 1) > v(m)) return "beginnt";
  if (v(m) >= 0.08) return "endet";
  return "neben";
}

export const SEASON_LABEL: Record<SeasonState, string> = {
  haupt: "Hauptsaison",
  beginnt: "Saison beginnt",
  endet: "Saison läuft aus",
  neben: "Nebensaison",
};

export type MapMode = "alle" | "winter" | string; // string = Art-ID

const modeSpecies = (mode: MapMode) =>
  mode === "alle" ? SPECIES.filter((s) => !s.frostTolerant) : mode === "winter" ? SPECIES.filter((s) => s.frostTolerant) : SPECIES.filter((s) => s.id === mode);

/**
 * Index für die Karte: Speisepilze (ohne Winterpilze), nur Winterpilze oder eine einzelne Art.
 * Mit Wald-Angabe wird jede Art mit ihrem Standort-Faktor gewichtet, bevor die besten drei zählen.
 */
export function mapIndex(w: Weather, i: number, mode: MapMode, wald?: Wald | null, p: ModelParams = DEFAULT_PARAMS): number {
  const k = kernel(p);
  const ranked = modeSpecies(mode)
    .map((s) => {
      const f = speciesFactors(s, w, i, k, p);
      return { species: s, f: wald ? { ...f, index: f.index * standortFactor(s.wald, wald) } : f };
    })
    .sort((a, b) => b.f.index - a.f.index);
  return overall(ranked, mode === "alle" ? w.time[i] : undefined);
}

/** Frost in den 14 Tagen bis Tag i: tiefster Wert und Anzahl Frosttage */
export function frostStats(w: Weather, i: number, days = 14): { min: number; frostDays: number } {
  let min = Infinity, frostDays = 0;
  for (let d = Math.max(0, i - days + 1); d <= i; d++) {
    const t = w.tmin[d];
    if (Number.isNaN(t)) continue;
    if (t < min) min = t;
    if (t < 0) frostDays++;
  }
  return { min, frostDays };
}
