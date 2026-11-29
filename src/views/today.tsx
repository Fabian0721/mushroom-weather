import type { ComponentChildren } from "preact";
import type { Place } from "../api/openmeteo";
import {
  bestWindow, dateLong, dayLabel, level, LEVEL_HEADLINE, LEVEL_LABEL, reasons, RELIABLE_DAYS, seasonState, SEASON_LABEL,
  windowText, type DayForecast, type Forecast,
} from "../model/forecast";
import { Pegel } from "../ui/pegel";
import { CAP_COLOR, Glyph, Icon } from "../ui/glyph";
import { errorText } from "../app";
import { Attribution, Wildschytz } from "./shared";

interface Props {
  place: Place;
  load: { state: string; msg?: string };
  fc: Forecast | null;
  day: DayForecast | null;
  sel: number;
  setSel: (n: number) => void;
  topbar: ComponentChildren;
  retry: () => void;
}

function leadText(day: DayForecast): string {
  const top = day.ranked.filter((r) => r.f.index >= 20).slice(0, 3).map((r) => r.species.name);
  const lv = level(day.index);
  if (!top.length) {
    return day.ranked[0].f.S < 0.3
      ? "Für die bekannten Speisepilze ist gerade Nebensaison."
      : "Die Saison passt, aber das Wetter bremst gerade.";
  }
  const list = top.length > 1 ? top.slice(0, -1).join(", ") + " und " + top[top.length - 1] : top[0];
  return lv >= 3 ? `Gute Chancen auf ${list}.` : `Am ehesten zu finden: ${list}.`;
}

export function Today({ place, load, fc, day, sel, setSel, topbar, retry }: Props) {
  const win = fc ? bestWindow(fc.days) : null;
  return (
    <>
      <header class="band">
        {topbar}
        <div class="wrap verdict" aria-live="polite">
          {load.state === "loading" && (
            <>
              <div class="when">Pilzwetter für {place.name}</div>
              <div class="skeleton" style={{ height: "48px", maxWidth: "420px" }} />
              <div class="skeleton" style={{ height: "20px", maxWidth: "300px", marginTop: "14px" }} />
            </>
          )}
          {load.state === "error" && (
            <div style={{ padding: "6px 0 24px" }}>
              <h1>Keine Wetterdaten</h1>
              <p class="lead">{errorText(load.msg!)}</p>
              <button class="btn primary" onClick={retry}>Erneut laden</button>
            </div>
          )}
          {day && (
            <>
              <div class="when">
                {dayLabel(day)}, {dateLong(day.date)}, in {place.name}
              </div>
              <h1>{LEVEL_HEADLINE[level(day.index)]}</h1>
              <div class="score">
                <span class="big num">
                  {Math.round(day.index)}
                  <small> von 100</small>
                </span>
                <span>{LEVEL_LABEL[level(day.index)]}</span>
              </div>
              <p class="lead">{leadText(day)}</p>
              {win && sel === 0 && (
                <div class="win">
                  <Icon name="heute" size={18} />
                  <span>Beste Zeit in den nächsten Tagen: {windowText(win)}</span>
                </div>
              )}
              {day.offset > RELIABLE_DAYS && <div class="win">Mehr als eine Woche voraus: Die Wettervorhersage kann sich noch deutlich ändern.</div>}
            </>
          )}
        </div>
        {fc ? <Pegel days={fc.days} sel={sel} onSelect={setSel} grow /> : load.state === "loading" ? <div class="wrap"><div class="skeleton" style={{ height: "200px", marginTop: "18px" }} /></div> : null}
        {!fc && <div style={{ height: "18px" }} />}
      </header>

      <main class="content wrap">
        {fc && day && (
          <div class="grid2">
            <div>
              <section class="sec" aria-labelledby="warum">
                <div class="sec-h"><h2 id="warum">Warum?</h2></div>
                <ul class="reasons">
                  {reasons(day, fc.weather).map((r) => (
                    <li class="reason" data-tone={r.tone}>
                      <h3>{r.title}</h3>
                      <span class={"tone " + r.tone}>{r.tone === "gut" ? "hilft" : r.tone === "mittel" ? "mittel" : "bremst"}</span>
                      <div class="meter" aria-hidden="true"><i style={{ width: `${Math.round(r.value * 100)}%` }} /></div>
                      <p>{r.text}</p>
                    </li>
                  ))}
                </ul>
              </section>
              <section class="sec">
                <div class="note">
                  <h3>Sicher sammeln</h3>
                  <p class="small" style={{ margin: 0 }}>
                    Die App sagt, wann sich die Suche lohnt. Sie bestimmt keine Pilze. Iss nur, was du sicher kennst, und lass
                    Zweifelsfälle von einer Pilzberatung prüfen. Im Notfall: 112 oder Giftnotruf.
                  </p>
                  <p style={{ margin: "10px 0 0" }}><a href="#wissen-sicher" style={{ fontWeight: 650 }}>Regeln und Giftnotruf</a></p>
                </div>
              </section>
            </div>
            <div>
              <section class="sec" aria-labelledby="jetzt">
                <div class="sec-h">
                  <h2 id="jetzt">Das wächst {sel === 0 ? "jetzt" : dayLabel(day).toLowerCase() === "morgen" ? "morgen" : "am " + dayLabel(day)}</h2>
                  <a href="#arten">Alle Arten</a>
                </div>
                <ul class="splist">
                  {day.ranked.slice(0, 6).map(({ species: s, f }) => <SpeciesRow s={s} f={f} date={day.date} />)}
                </ul>
              </section>
              <section class="sec"><Wildschytz /></section>
            </div>
          </div>
        )}
        <Attribution />
      </main>
    </>
  );
}

export function SpeciesRow({ s, f, date }: { s: any; f: { index: number }; date: string }) {
  const lv = level(f.index);
  const deadly = s.lookalikes.some((l: any) => l.danger === "toedlich");
  return (
    <li>
      <a class="sprow" href={"#art-" + s.id}>
        <Glyph shape={s.shape} cap={CAP_COLOR[s.id]} size={44} />
        <span>
          <span class="nm">{s.name}</span>
          <br />
          <span class="sub">
            {SEASON_LABEL[seasonState(s, date)]}
            {deadly && <span class="warn-dot">, tödlicher Doppelgänger</span>}
          </span>
        </span>
        <span class={`chip lv${lv}`} aria-label={`Index ${Math.round(f.index)} von 100`}>{Math.round(f.index)}</span>
      </a>
    </li>
  );
}
