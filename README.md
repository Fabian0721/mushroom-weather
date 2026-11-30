# Pilzwetter

**Wann lohnt sich die Pilzsuche?** Pilzwetter verbindet Regen, Temperatur und echte Funddaten zu einem Pilz-Index (0 bis 100) für die nächsten 14 Tage, für 22 bekannte Speisepilze in Deutschland.

![Pilzwetter](public/og.png)

## Funktionen

- **Pilzpegel:** Index für heute und die nächsten 13 Tage, mit bestem Zeitfenster
- **Warum?** Klartext-Begründung: Bodenfeuchte, Temperatur, Frost, Jahreszeit
- **22 Speisepilze** mit Chancen je Tag, Saisonkurve aus GBIF-Funden, Lebensraum, Küche, Schutzstatus und Verwechslungsgefahr (tödliche Doppelgänger hervorgehoben)
- **Karte:** Pilz-Index für ganz Deutschland mit Feinraster beim Reinzoomen, Frost-Ansicht, Winterpilze, Wald eingerechnet
- **Wissen:** Regeln zum sicheren Sammeln, Giftnotruf nach Bundesland, Rechtslage, Methode und Backtest
- Standort per GPS oder Ortssuche, Orte werden nur lokal gespeichert
- Installierbar als App (PWA), Dunkelmodus, ohne Konto, ohne Tracking, Schriften selbst gehostet

Die App bestimmt **keine** Pilze. Sie sagt nur, wann die Bedingungen gut sind.

## Der Pilz-Index

```
Index = 100 × S × K × (0,1 + 0,9 × M × T)      je Art (Modell v2)
Tag   = Mittel der 3 besten Arten × allgemeine Pilzaktivität im Jahresverlauf
Karte = wie Tag, jede Art zusätzlich × Standort-Faktor (passender Wald in der Zelle)
```

| Baustein | Bedeutung | Daten |
|---|---|---|
| M Feuchte, Bodenpilze | Wurzel aus F. F: Netto-Regen (Regen minus halbe Verdunstung) der letzten 35 Tage, am stärksten gewichtet vor 8 bis 14 Tagen | Open-Meteo |
| M Feuchte, Holzpilze | mittlere Luftfeuchte der letzten 14 Tage, 70 % = 0, 90 % = 1 | Open-Meteo |
| T Temperatur | 14-Tage-Mittel im Temperaturfenster der Art (aus den Fundtemperaturen im Backtest) | Open-Meteo, GBIF |
| S Saison | Anteil der Funde im Jahresverlauf | GBIF, Deutschland 2010 bis 2025 |
| K Korrektur | Frost der letzten 14 Tage, gestuft nach Artgruppe (Herbstpilze ×0,4 ab −2 °C und ×0,2 ab −4 °C, späte Arten ×0,7 und ×0,5, Morcheln ×0,5 und ×0,3, Winterpilze ohne Abzug), dazu Hitze | Open-Meteo |
| Standort | 0,2 bis 1 je nach Anteil von Nadel- oder Laubwald (bei Wiesenarten: offener Fläche) in der Kartenzelle | Copernicus Global Land Cover 100 m, 2019 |

Code: [`src/model/core.ts`](src/model/core.ts), [`src/model/forecast.ts`](src/model/forecast.ts), [`src/model/standort.ts`](src/model/standort.ts). Arten: [`src/data/species.ts`](src/data/species.ts), Merkmale und Temperaturfenster: [`src/data/traits.ts`](src/data/traits.ts).

### Backtest (29.11.2026)

6.338 GBIF-Funde aller 22 Arten (2022 bis 2025) an 96 Orten in Deutschland, Wetter aus dem Open-Meteo-Archiv der Vorhersagemodelle. Gemessen wird, wie oft ein Fundtag einen höheren Wert hat als ein Kontrolltag am selben Ort (AUC). Temperaturfenster kreuzvalidiert über die Orte.

| | Modell v2 | Modell v1 |
|---|---|---|
| Ganzes Jahr | 0,845 | 0,845 |
| Gleiche Saison, andere Jahre (nur Wetter) | **0,566** | 0,557 |
| davon Bodenpilze | 0,585 | 0,575 |
| davon Holzpilze | 0,534 | 0,526 |

Der Gewinn innerhalb der Saison liegt mit 95 % Sicherheit zwischen +0,002 und +0,019. Die Jahreszeit erklärt den größten Teil, das Wetter hilft messbar, aber moderat. Was nicht geholfen hat: die Bodenfeuchte des Wettermodells (allein 0,59 gegen 0,62 für den Regen-Baustein, als Beimischung kein Gewinn) und andere Frost-Regeln (die Trefferquote reagiert darauf nicht, die Frost-Stufen folgen der Sammelpraxis). Der Standort-Faktor ist nicht kalibriert. Ergebnisse je Art: [`src/data/backtest.ts`](src/data/backtest.ts).

Wiederholen: Workflow „Backtest“ in GitHub Actions starten (`scripts/backtest/`: Funde laden, Wetter laden, auswerten). Walddaten neu erzeugen: Workflow „Walddaten“.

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
