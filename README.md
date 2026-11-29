# Pilzwetter

**Wann lohnt sich die Pilzsuche?** Pilzwetter verbindet Regen, Temperatur und echte Funddaten zu einem Pilz-Index (0 bis 100) für die nächsten 14 Tage, für 22 bekannte Speisepilze in Deutschland.

![Pilzwetter](public/og.png)

## Funktionen

- **Pilzpegel:** Index für heute und die nächsten 13 Tage, mit bestem Zeitfenster
- **Warum?** Klartext-Begründung: Bodenfeuchte, Temperatur, Frost, Jahreszeit
- **22 Speisepilze** mit Chancen je Tag, Saisonkurve aus GBIF-Funden, Lebensraum, Küche, Schutzstatus und Verwechslungsgefahr (tödliche Doppelgänger hervorgehoben)
- **Karte:** Pilz-Index im Umkreis von etwa 25 km
- **Wissen:** Regeln zum sicheren Sammeln, Giftnotruf nach Bundesland, Rechtslage, Methode und Backtest
- Standort per GPS oder Ortssuche, Orte werden nur lokal gespeichert
- Installierbar als App (PWA), Dunkelmodus, ohne Konto, ohne Tracking, Schriften selbst gehostet

Die App bestimmt **keine** Pilze. Sie sagt nur, wann die Bedingungen gut sind.

## Der Pilz-Index

```
Index = 100 × S × (0,25 + 0,75 × √F × T × K)      je Art
Tag   = Mittel der 3 besten Arten × allgemeine Pilzaktivität im Jahresverlauf
```

| Baustein | Bedeutung | Daten |
|---|---|---|
| F Feuchte | Netto-Regen (Regen minus halbe Verdunstung) der letzten 35 Tage, am stärksten gewichtet vor 8 bis 14 Tagen | Open-Meteo |
| T Temperatur | 7-Tage-Mittel im Temperaturfenster der Artgruppe | Open-Meteo |
| S Saison | Anteil der Funde im Jahresverlauf | GBIF, Deutschland 2010 bis 2025 |
| K Korrektur | Nachtfrost (außer Winterarten), Hitze | Open-Meteo |

Code: [`src/model/core.ts`](src/model/core.ts), [`src/model/forecast.ts`](src/model/forecast.ts), Arten: [`src/data/species.ts`](src/data/species.ts).

### Backtest (29.11.2026)

2.528 GBIF-Funde (2023 bis 2025, 10 Arten) an 60 Orten in Deutschland, Wetterhistorie von Open-Meteo (ERA5). Gemessen wird, wie oft ein Fundtag einen höheren Wert hat als ein Zufallstag am selben Ort (AUC).

| | Pilz-Index | alte Version (10-Tage-Regensumme) |
|---|---|---|
| Ganzes Jahr | **0,87** | 0,56 |
| Gleiche Saison, andere Jahre (nur Wetter) | **0,58** | 0,53 |

Die Jahreszeit erklärt den größten Teil, das Wetter verbessert die Trefferquote innerhalb der Saison messbar, aber moderat. Ergebnisse je Art: [`src/data/backtest.ts`](src/data/backtest.ts).

## Entwicklung

```bash
npm install
npm run dev        # Entwicklungsserver
npm test           # Unit-Tests (Modell mit echten Wetterdaten)
npm run build      # Produktions-Build nach dist/
node tests/e2e.mjs --shots   # Browser-Test mit aufgezeichneten Daten, Screenshots in tests/shots/
```

Stack: Preact, TypeScript, Vite, Leaflet, vite-plugin-pwa. Keine Server-Komponente: Der Browser ruft Open-Meteo direkt ab.

## Veröffentlichen

Der Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) testet jeden Push und veröffentlicht `main` auf GitHub Pages (Einstellungen > Pages > Source: GitHub Actions). Jeder andere statische Hoster funktioniert ebenso (`dist/` hochladen).

## Datenquellen und Lizenzen

- Wetter: [Open-Meteo.com](https://open-meteo.com/), CC BY 4.0. Die kostenlose API ist nur für nicht-kommerzielle Nutzung. Bei kommerzieller Nutzung ist ein Open-Meteo-Tarif oder Selbst-Hosting nötig.
- Funddaten: [GBIF.org](https://www.gbif.org/)
- Karte: © OpenStreetMap-Mitwirkende (ODbL), Ortsname per Nominatim
- Giftnotrufe: Verzeichnis der Giftinformationszentren (BfR)

Die erste Version von 2022 liegt in [`legacy/pilzwetter-2022`](legacy/pilzwetter-2022).

Code: CC0 1.0.
