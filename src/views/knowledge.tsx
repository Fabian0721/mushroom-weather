import type { ComponentChildren } from "preact";
import { GIFTNOTRUF, RULES, telHref } from "../data/safety";
import { BACKTEST } from "../data/backtest";
import { Attribution, Wildschytz } from "./shared";

const pct = (v: number) => `${Math.round(v * 100)}`;
const de = (v: number) => v.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function Knowledge({ topbar }: { topbar: ComponentChildren }) {
  return (
    <>
      <header class="pagehead">
        {topbar}
        <div class="wrap">
          <h1>Wissen für die Pilzsuche</h1>
          <p>Sicher sammeln, im Notfall richtig handeln und verstehen, wie der Pilz-Index entsteht.</p>
          <nav class="filters" style={{ marginTop: "16px" }} aria-label="Abschnitte">
            <a class="btn ghost-light" href="#wissen-sicher">Sicher sammeln</a>
            <a class="btn ghost-light" href="#wissen-notruf">Giftnotruf</a>
            <a class="btn ghost-light" href="#wissen-recht">Was ist erlaubt?</a>
            <a class="btn ghost-light" href="#wissen-index">Der Index</a>
            <a class="btn ghost-light" href="#wissen-daten">Datenschutz</a>
          </nav>
        </div>
      </header>
      <main class="content wrap">
        <div class="prose">
          <h2 id="wissen-sicher">Sicher sammeln</h2>
          <ol>{RULES.map((r) => <li>{r}</li>)}</ol>
          <p>
            Unter den heimischen Röhrlingen gibt es keine tödlich giftigen Arten, deshalb raten Pilzsachverständige Einsteigern oft, mit Röhrlingen zu beginnen. Pilzberatungen und
            geprüfte Pilzsachverständige in deiner Nähe findest du bei der{" "}
            <a href="https://www.dgfm-ev.de/" target="_blank" rel="noopener">Deutschen Gesellschaft für Mykologie (DGfM)</a>.
          </p>

          <h2 id="wissen-notruf">Notfall: Verdacht auf Pilzvergiftung</h2>
          <p>
            Bei Übelkeit, Erbrechen, Durchfall, Schwindel oder Sehstörungen nach einer Pilzmahlzeit: sofort Hilfe holen, auch wenn die Beschwerden erst viele Stunden später
            auftreten. Bei Bewusstlosigkeit, Atemnot oder Krampfanfall immer <b>112</b> anrufen. Pilzreste und Erbrochenes aufheben, sie helfen bei der Bestimmung.
          </p>
          <table class="tox">
            <tbody>
              <tr>
                <td><b>Notruf</b><br /><span class="small muted">Lebensgefahr, ganz Deutschland</span></td>
                <td><a href={telHref("112").replace("+49112", "112")}>112</a></td>
              </tr>
              {GIFTNOTRUF.map((g) => (
                <tr>
                  <td>Giftnotruf {g.center}<br /><span class="small muted">{g.region}</span></td>
                  <td><a href={telHref(g.tel)}>{g.tel}</a></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p class="tiny muted" style={{ marginTop: "8px" }}>Quelle: Verzeichnis der Giftinformationszentren (BfR) und aponet.de. Österreich: +43 1 406 43 43, Schweiz: 145.</p>

          <h2 id="wissen-recht">Was ist erlaubt?</h2>
          <ul>
            <li>Pilze dürfen nur in geringen Mengen für den eigenen Bedarf gesammelt werden. Wie viel das ist, legen Länder und Behörden teils unterschiedlich aus.</li>
            <li>
              Steinpilz, alle Pfifferlinge, Birkenpilze und Rotkappen, Morcheln, Schweinsohr und Brätling sind nach der Bundesartenschutzverordnung besonders geschützt. Für sie gilt eine
              Ausnahme: geringe Mengen für den eigenen Bedarf sind erlaubt.
            </li>
            <li>Andere besonders geschützte Arten wie Kaiserling, Trüffel oder Grünling dürfen gar nicht gesammelt werden.</li>
            <li>In Naturschutzgebieten und Nationalparks ist Pilzesammeln verboten. Gewerbliches Sammeln braucht eine Genehmigung.</li>
          </ul>

          <h2 id="wissen-index">So funktioniert der Pilz-Index</h2>
          <p>
            Pilze reagieren verzögert auf Regen: Das Myzel braucht durchfeuchteten Boden, die Fruchtkörper erscheinen meist ein bis zwei Wochen später. Der Index (0 bis 100) verbindet
            deshalb vier Bausteine für jede Art:
          </p>
          <ul>
            <li><b>Feuchte bei Bodenpilzen:</b> Regen der letzten fünf Wochen abzüglich eines Teils der Verdunstung, am stärksten gewichtet vor etwa 8 bis 14 Tagen.</li>
            <li><b>Feuchte bei Holzpilzen:</b> Für Arten an Holz wie Austern-Seitling, Hallimasch oder Judasohr zählt die Luftfeuchte der letzten 14 Tage. Regen sagt bei ihnen fast nichts aus.</li>
            <li><b>Temperatur:</b> Mitteltemperatur der letzten 14 Tage im Vergleich zum Wohlfühlbereich der Art. Den Bereich lesen wir für jede Art aus den Temperaturen an ihren Fundtagen ab.</li>
            <li><b>Saison:</b> Wann die Art in Deutschland tatsächlich gefunden wird, aus rund 64.000 dokumentierten Funden der 22 Arten (GBIF, 2010 bis 2025).</li>
            <li><b>Frost und Hitze:</b> Frost unter −2 °C in den letzten 14 Tagen drückt Röhrlinge, Parasol und die meisten Herbstpilze stark, denn gefrorene Fruchtkörper sind kein Speisepilz mehr. Späte Arten wie Trompetenpfifferling oder Violetter Rötelritterling halten mehr aus, Winterpilze stört Frost nicht. Hitzewellen bremsen ebenfalls.</li>
            <li><b>Standort auf der Karte:</b> Die Karte rechnet ein, wie viel passender Wald in einer Zelle steht (Nadel- oder Laubwald je nach Art, Copernicus-Satellitendaten). Wo er fehlt, sinkt der Index.</li>
          </ul>
          <p>Der Index für einen Tag ist das Mittel der drei aussichtsreichsten Arten, gewichtet damit, wie viel im Jahresverlauf insgesamt wächst: Ein guter Tag im Oktober zählt mehr als einer im Januar. Grundlage sind die Wetterdaten von Open-Meteo, bis 16 Tage voraus. Die Saisondaten stammen aus Deutschland und passen für Mitteleuropa.</p>

          <h3 style={{ marginTop: "22px" }}>Wie gut trifft er?</h3>
          <p>
            Wir haben den Index an {BACKTEST.finds.toLocaleString("de-DE")} echten Funden aller {BACKTEST.speciesCount} Arten aus den Jahren {BACKTEST.years} an {BACKTEST.places} Orten in Deutschland getestet. Gemessen
            wird, wie oft der Fundtag einen höheren Index hat als ein Vergleichstag am selben Ort (AUC: 0,5 wäre Raten, 1 wäre perfekt).
          </p>
          <div class="stat">
            <div><b class="num">{de(BACKTEST.aucYear.model)}</b><span class="small muted">Pilz-Index übers Jahr</span></div>
            <div><b class="num">{de(BACKTEST.aucSeason.model)}</b><span class="small muted">Wetter allein, innerhalb der Saison</span></div>
            <div><b class="num">{de(BACKTEST.aucSeason.v1)}</b><span class="small muted">Dasselbe mit dem alten Modell</span></div>
          </div>
          <div class="bars" role="img" aria-label="Trefferquote je Art">
            {BACKTEST.species.map((s) => (
              <div class={"row" + (s.year >= 0.9 ? " best" : "")}>
                <span>{s.name}</span>
                <span class="track"><i style={{ width: `${Math.max(0, (s.year - 0.5) / 0.5) * 100}%` }} /></span>
                <span class="num" style={{ textAlign: "right" }}>{de(s.year)}</span>
              </div>
            ))}
          </div>
          <p class="tiny muted" style={{ marginTop: "-4px" }}>Trefferquote übers Jahr je Art. Die Balken beginnen bei 0,5 (Raten).</p>
          <p class="small muted">
            Ehrliche Einordnung: Die Jahreszeit erklärt den größten Teil. Innerhalb der Saison hilft das Wetter messbar, aber nicht stark, am deutlichsten bei Morcheln, Hallimasch und
            Steinpilzen. Beim Schwefelporling und beim Semmelstoppelpilz sagt das Wetter praktisch nichts aus. Die Bodenfeuchte aus dem Wettermodell haben wir ebenfalls geprüft: Sie trifft
            schlechter als unser Regen-Baustein ({de(BACKTEST.soil.alone)} gegen {de(BACKTEST.soil.rainAlone)}) und bringt zusätzlich nichts, deshalb zeigen wir sie nur an. Der Standort-Baustein der Karte ist eine
            begründete Gewichtung, er lässt sich mit Funddaten nicht sauber prüfen. Funddaten aus Bürgerwissenschaft sind außerdem verzerrt: Gemeldet wird vor allem am Wochenende und in
            Stadtnähe. Der Test läuft als Skript und wird mit jeder Saison wiederholt.
          </p>

          <h2 id="wissen-daten">Datenschutz und Quellen</h2>
          <ul>
            <li>Pilzwetter braucht kein Konto und setzt keine Tracking-Cookies. Deine Orte werden nur auf deinem Gerät gespeichert.</li>
            <li>
              Für die Vorhersage sendet dein Browser die Koordinaten des gewählten Orts an <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>, für die Ortssuche den
              Suchbegriff. Wenn du „Meinen Standort“ nutzt, wird der Ortsname über OpenStreetMap Nominatim ermittelt. Die Karte lädt Kacheln von OpenStreetMap. Dabei wird jeweils deine
              IP-Adresse übertragen.
            </li>
            <li>Schriften werden von diesem Server geladen, nicht von Google.</li>
          </ul>
          <p class="small">
            Quellen: Wetter und Wetterhistorie von Open-Meteo.com (CC BY 4.0), Funddaten von GBIF.org, Karten von OpenStreetMap-Mitwirkenden (ODbL), Giftnotrufe nach dem Verzeichnis des
            BfR, Schutzstatus nach Bundesartenschutzverordnung, Walddaten aus Copernicus Global Land Cover 100 m (Buchhorn et al. 2020, CC BY 4.0).
          </p>
          <p>
            <a href="https://www.wildschytz.com/policies/legal-notice" target="_blank" rel="noopener">Impressum</a>{"   "}
            <a href="https://www.wildschytz.com/policies/privacy-policy" target="_blank" rel="noopener">Datenschutzerklärung</a>
          </p>
          <div style={{ marginTop: "28px" }}><Wildschytz /></div>
        </div>
        <Attribution />
      </main>
    </>
  );
}
