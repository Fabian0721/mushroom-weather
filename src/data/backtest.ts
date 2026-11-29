/**
 * Ergebnis des Backtests vom 29.11.2026.
 * Daten: GBIF-Funde mit Datum und Koordinate (Unschärfe höchstens 5 km) aus Deutschland, 2023 bis 2025,
 * an den 60 Orten (0,2°-Raster) mit den meisten Funden. Wetter: Open-Meteo Historical Weather (ERA5).
 * Vergleich: Fundtage gegen Zufallstage am selben Ort.
 *   "Ganzes Jahr": Zufallstage über das ganze Jahr verteilt.
 *   "Gleiche Saison": Zufallstage um denselben Kalendertag, aber in anderen Jahren (misst nur das Wetter).
 * AUC 0,5 = Zufall, 1,0 = perfekt. Hinweis: Die Saisonkurven stammen ebenfalls aus GBIF (2010 bis 2025).
 */
export const BACKTEST = {
  date: "2026-11-29",
  finds: 2528,
  places: 60,
  years: "2023 bis 2025",
  aucYear: { model: 0.865, old: 0.555 },
  aucSeason: { model: 0.577, old: 0.533 },
  species: [
    { id: "morchel", name: "Speise-Morchel", n: 100, year: 0.94, old: 0.54, season: 0.75 },
    { id: "steinpilz", name: "Steinpilz", n: 355, year: 0.91, old: 0.57, season: 0.64 },
    { id: "marone", name: "Maronen-Röhrling", n: 377, year: 0.9, old: 0.52, season: 0.57 },
    { id: "schopftintling", name: "Schopf-Tintling", n: 220, year: 0.9, old: 0.51, season: 0.54 },
    { id: "parasol", name: "Parasol", n: 360, year: 0.87, old: 0.56, season: 0.59 },
    { id: "samtfussruebling", name: "Samtfußrübling", n: 144, year: 0.85, old: 0.53, season: 0.54 },
    { id: "krause-glucke", name: "Krause Glucke", n: 205, year: 0.84, old: 0.55, season: 0.49 },
    { id: "pfifferling", name: "Pfifferling", n: 257, year: 0.8, old: 0.65, season: 0.57 },
    { id: "austernseitling", name: "Austern-Seitling", n: 332, year: 0.79, old: 0.51, season: 0.53 },
  ],
} as const;
