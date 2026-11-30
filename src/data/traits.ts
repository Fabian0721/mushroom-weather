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
  hallimasch: { growsOn: "holz", frost: "herbst", wald: "beide" },
  schopftintling: { growsOn: "boden", frost: "herbst", wald: "offen" },
  austernseitling: { growsOn: "holz", frost: "keiner", wald: "laub" },
  samtfussruebling: { growsOn: "holz", frost: "keiner", wald: "laub" },
  morchel: { growsOn: "boden", frost: "fruehjahr", wald: "laub" },
  herbsttrompete: { growsOn: "boden", frost: "herbst", wald: "laub" },
  trompetenpfifferling: { growsOn: "boden", frost: "spaet", wald: "nadel" },
  semmelstoppelpilz: { growsOn: "boden", frost: "spaet", wald: "beide" },
  "violetter-roetelritterling": { growsOn: "boden", frost: "spaet", wald: "beide" },
  schwefelporling: { growsOn: "holz", frost: "spaet", wald: "laub" },
  riesenbovist: { growsOn: "boden", frost: "herbst", wald: "offen" },
  judasohr: { growsOn: "holz", frost: "keiner", wald: "laub" },
  wiesenchampignon: { growsOn: "boden", frost: "herbst", wald: "offen" },
  butterpilz: { growsOn: "boden", frost: "spaet", wald: "nadel" },
  birkenpilz: { growsOn: "boden", frost: "herbst", wald: "laub" },
  edelreizker: { growsOn: "boden", frost: "spaet", wald: "nadel" },
  frauentaeubling: { growsOn: "boden", frost: "herbst", wald: "laub" },
};

/**
 * Temperaturfenster je Art (Mittel der letzten 14 Tage, °C), abgeleitet aus den Fundtemperaturen im Backtest:
 * [10 %-Wert − 3, 25 %-Wert, 75 %-Wert, 90 %-Wert + 3]. Wird von scripts/backtest/analyse.ts ausgegeben.
 * Stand: Backtest vom 29.11.2026 (6.338 Funde, 96 Orte, 2022 bis 2025). Arten ohne Eintrag nutzen das Fenster ihrer Gruppe aus species.ts.
 * Die Frost-Klassen folgen der Sammelpraxis (gefrorene Fruchtkörper sind kein Speisepilz mehr) und, wo die Funddaten reichen, dem Backtest.
 */
export const TEMP_WINDOWS: Record<string, TempWindow> = {
  steinpilz: [7.6, 11.8, 16.6, 21.2],
  pfifferling: [6.3, 12.8, 17.9, 22.8],
  marone: [7.3, 11.5, 16.3, 20.9],
  parasol: [7.8, 12.8, 17.5, 21.6],
  "krause-glucke": [5, 10.8, 16.9, 22],
  hallimasch: [6.6, 11.1, 12.4, 16.1],
  schopftintling: [7.8, 12.3, 17, 21.7],
  austernseitling: [-1.4, 3.6, 11.3, 17.9],
  samtfussruebling: [-1.7, 2.8, 6.3, 11.1],
  morchel: [4.6, 8.8, 10.5, 15],
  herbsttrompete: [4.9, 9.8, 17.9, 22.2],
  trompetenpfifferling: [1.6, 9.7, 13.5, 19.9],
  semmelstoppelpilz: [2.1, 9.8, 16.1, 21.7],
  "violetter-roetelritterling": [4.5, 9, 11.8, 15.7],
  schwefelporling: [3.3, 11.5, 15.2, 20.3],
  riesenbovist: [7.7, 12.6, 18.7, 23.5],
  judasohr: [-1.6, 2.4, 6.5, 11.1],
  wiesenchampignon: [7.3, 11.3, 17.4, 21.9],
  butterpilz: [5.6, 9.9, 14.2, 20.1],
  birkenpilz: [7.1, 11.3, 16.4, 20.7],
  edelreizker: [5.4, 10.1, 13.4, 19],
  frauentaeubling: [7.5, 12, 17.8, 22.6],
};
