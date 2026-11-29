import type { FrostClass, TempWindow } from "../model/core";

/** Wo die Art wächst: bestimmt, welcher Waldtyp auf der Karte zählt */
export type Habitat = "nadel" | "laub" | "beide" | "offen";

export interface Traits {
  growsOn: "boden" | "holz";
  frost: FrostClass;
  wald: Habitat;
}

export const TRAITS: Record<string, Traits> = {
  steinpilz: { growsOn: "boden", frost: "herbst", wald: "beide" },
  pfifferling: { growsOn: "boden", frost: "spaet", wald: "beide" },
  marone: { growsOn: "boden", frost: "herbst", wald: "nadel" },
  parasol: { growsOn: "boden", frost: "herbst", wald: "beide" },
  "krause-glucke": { growsOn: "holz", frost: "spaet", wald: "nadel" },
  hallimasch: { growsOn: "holz", frost: "spaet", wald: "beide" },
  schopftintling: { growsOn: "boden", frost: "herbst", wald: "offen" },
  austernseitling: { growsOn: "holz", frost: "keiner", wald: "laub" },
  samtfussruebling: { growsOn: "holz", frost: "keiner", wald: "laub" },
  morchel: { growsOn: "boden", frost: "fruehjahr", wald: "laub" },
  herbsttrompete: { growsOn: "boden", frost: "herbst", wald: "laub" },
  trompetenpfifferling: { growsOn: "boden", frost: "spaet", wald: "nadel" },
  semmelstoppelpilz: { growsOn: "boden", frost: "herbst", wald: "beide" },
  "violetter-roetelritterling": { growsOn: "boden", frost: "spaet", wald: "beide" },
  schwefelporling: { growsOn: "holz", frost: "herbst", wald: "laub" },
  riesenbovist: { growsOn: "boden", frost: "herbst", wald: "offen" },
  judasohr: { growsOn: "holz", frost: "keiner", wald: "laub" },
  wiesenchampignon: { growsOn: "boden", frost: "herbst", wald: "offen" },
  butterpilz: { growsOn: "boden", frost: "herbst", wald: "nadel" },
  birkenpilz: { growsOn: "boden", frost: "herbst", wald: "laub" },
  edelreizker: { growsOn: "boden", frost: "herbst", wald: "nadel" },
  frauentaeubling: { growsOn: "boden", frost: "herbst", wald: "laub" },
};

/**
 * Temperaturfenster je Art (Mittel der letzten 14 Tage, °C), abgeleitet aus den Fundtemperaturen im Backtest:
 * [10 %-Wert − 3, 25 %-Wert, 75 %-Wert, 90 %-Wert + 3]. Wird von scripts/backtest/analyse.ts ausgegeben.
 * Arten ohne Eintrag nutzen das Fenster ihrer Gruppe aus species.ts.
 */
export const TEMP_WINDOWS: Record<string, TempWindow> = {};
