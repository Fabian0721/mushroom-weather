/**
 * Ergebnis des Backtests vom 2026-11-29, erzeugt von scripts/backtest (GitHub Actions, Workflow "Backtest").
 * Daten: GBIF-Funde aller 22 Arten mit Datum und Koordinate (Unschärfe höchstens 5 km) aus Deutschland, 2022 bis 2025,
 * an den 96 Orten (0,2°-Raster) mit den meisten Funden. Wetter: Open-Meteo, Archiv der Vorhersagemodelle.
 * Vergleich: Fundtage gegen Kontrolltage am selben Ort.
 *   "year": Zufallstage über das ganze Jahr.
 *   "season": gleicher Kalendertag ±10 Tage in anderen Jahren (misst nur das Wetter).
 * Die Temperaturfenster je Art werden kreuzvalidiert: bestimmt auf der einen Hälfte der Orte, geprüft auf der anderen.
 * AUC 0,5 = Zufall, 1,0 = perfekt. Hinweis: Die Saisonkurven stammen ebenfalls aus GBIF (2010 bis 2025).
 */
export const BACKTEST = {
  date: "2026-11-29",
  finds: 6338,
  controls: 62932,
  places: 96,
  speciesCount: 22,
  years: "2022 bis 2025",
  aucYear: { model: 0.845, v1: 0.845 },
  aucSeason: { model: 0.566, v1: 0.557, ground: 0.585, groundV1: 0.575, wood: 0.534, woodV1: 0.526 },
  /** 95-%-Bereich des Gewinns von v2 gegenüber v1 innerhalb der Saison (Orte neu gezogen) */
  gain95: [0.002, 0.019],
  /** Bodenfeuchte des Wettermodells allein gegen den Regen-Kern allein (Bodenpilze, innerhalb der Saison) */
  soil: { alone: 0.592, rainAlone: 0.623 },
  species: [
    { id: "hallimasch", name: "Hallimasch", n: 134, year: 0.97, season: 0.67, seasonV1: 0.61 },
    { id: "morchel", name: "Speise-Morchel", n: 171, year: 0.96, season: 0.74, seasonV1: 0.7 },
    { id: "violetter-roetelritterling", name: "Violetter Rötelritterling", n: 153, year: 0.93, season: 0.58, seasonV1: 0.59 },
    { id: "steinpilz", name: "Steinpilz", n: 413, year: 0.92, season: 0.63, seasonV1: 0.61 },
    { id: "edelreizker", name: "Edel-Reizker", n: 161, year: 0.9, season: 0.53, seasonV1: 0.54 },
    { id: "marone", name: "Maronen-Röhrling", n: 464, year: 0.9, season: 0.6, seasonV1: 0.59 },
    { id: "butterpilz", name: "Butterpilz", n: 325, year: 0.89, season: 0.54, seasonV1: 0.54 },
    { id: "birkenpilz", name: "Birkenpilz", n: 268, year: 0.88, season: 0.55, seasonV1: 0.54 },
    { id: "wiesenchampignon", name: "Wiesen-Champignon", n: 113, year: 0.88, season: 0.59, seasonV1: 0.55 },
    { id: "herbsttrompete", name: "Herbsttrompete", n: 101, year: 0.87, season: 0.57, seasonV1: 0.58 },
    { id: "parasol", name: "Parasol", n: 404, year: 0.87, season: 0.6, seasonV1: 0.58 },
    { id: "judasohr", name: "Judasohr", n: 640, year: 0.86, season: 0.56, seasonV1: 0.53 },
    { id: "krause-glucke", name: "Krause Glucke", n: 323, year: 0.86, season: 0.5, seasonV1: 0.5 },
    { id: "schopftintling", name: "Schopf-Tintling", n: 345, year: 0.86, season: 0.56, seasonV1: 0.55 },
    { id: "samtfussruebling", name: "Samtfußrübling", n: 244, year: 0.85, season: 0.56, seasonV1: 0.55 },
    { id: "trompetenpfifferling", name: "Trompetenpfifferling", n: 137, year: 0.84, season: 0.53, seasonV1: 0.53 },
    { id: "semmelstoppelpilz", name: "Semmelstoppelpilz", n: 137, year: 0.83, season: 0.48, seasonV1: 0.49 },
    { id: "riesenbovist", name: "Riesenbovist", n: 298, year: 0.82, season: 0.62, seasonV1: 0.6 },
    { id: "pfifferling", name: "Pfifferling", n: 322, year: 0.8, season: 0.6, seasonV1: 0.59 },
    { id: "frauentaeubling", name: "Frauentäubling", n: 197, year: 0.79, season: 0.55, seasonV1: 0.56 },
    { id: "austernseitling", name: "Austern-Seitling", n: 529, year: 0.74, season: 0.53, seasonV1: 0.52 },
    { id: "schwefelporling", name: "Schwefelporling", n: 459, year: 0.66, season: 0.48, seasonV1: 0.5 },
  ],
} as const;
