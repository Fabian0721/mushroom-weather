import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import { SPECIES, SPECIES_BY_ID, DANGER_LABEL } from "../data/species";
import {
  dateLong, dayLabel, dayNum, level, LEVEL_LABEL, localToday, monthName, RELIABLE_DAYS, seasonState, SEASON_LABEL, weekdayShort,
  type DayForecast, type Forecast,
} from "../model/forecast";
import { CAP_COLOR, Glyph, Icon } from "../ui/glyph";
import { SpeciesRow } from "./today";
import { Attribution, Wildschytz } from "./shared";
import { errorText } from "../app";

type Filter = "chance" | "alle" | "einsteiger";

const de1 = (n: number) => n.toLocaleString("de-DE", { maximumFractionDigits: 0 });
const FROST_TEXT = {
  keiner: "Frost: Winterpilz, Frost stört nicht.",
  fruehjahr: "Frost: Nachtfrost unter −2 °C halbiert die Chancen für rund zwei Wochen.",
  spaet: "Frost: hält leichten Frost aus, unter −4 °C wird es deutlich weniger.",
  herbst: "Frost: empfindlich. Nach Frost unter −2 °C bricht die Art für rund zwei Wochen stark ein.",
} as const;

export function DayPicker({ fc, sel, setSel }: { fc: Forecast; sel: number; setSel: (n: number) => void }) {
  return (
    <div class="dayscroll" role="group" aria-label="Tag wählen">
      {fc.days.map((d) => (
        <button aria-pressed={d.offset === sel} onClick={() => setSel(d.offset)} class={d.offset > RELIABLE_DAYS ? "unsure" : ""}>
          <b>{d.offset === 0 ? "Heute" : weekdayShort(d.date)}</b>
          {dayNum(d.date)}.
        </button>
      ))}
    </div>
  );
}

export function SpeciesList({ fc, day, sel, setSel, topbar, load, retry }: { fc: Forecast | null; day: DayForecast | null; sel: number; setSel: (n: number) => void; topbar: ComponentChildren; load: any; retry: () => void }) {
  const [filter, setFilter] = useState<Filter>("chance");
  const date = day?.date ?? localToday();
  let rows = day ? day.ranked : SPECIES.map((s) => ({ species: s, f: { index: 0 } as any }));
  if (filter === "einsteiger") rows = rows.filter((r) => r.species.beginner);
  if (filter === "chance") rows = rows.filter((r) => r.f.index >= 10 || seasonState(r.species, date) === "haupt");
  return (
    <>
      <header class="pagehead">
        {topbar}
        <div class="wrap">
          <h1>Speisepilze und ihre Chancen</h1>
          <p>{SPECIES.length} bekannte Speisepilze, sortiert nach dem Pilz-Index für {day ? `${dayLabel(day).toLowerCase() === "heute" ? "heute" : dayLabel(day)}, ${dateLong(day.date)}` : "heute"}.</p>
        </div>
      </header>
      <main class="content wrap">
        {load.state === "error" && (
          <div class="err" style={{ marginBottom: "18px" }}>
            {errorText(load.msg)} <button class="btn" onClick={retry}>Erneut laden</button>
          </div>
        )}
        <div class="maptools">
          {fc && <DayPicker fc={fc} sel={sel} setSel={setSel} />}
          <div class="filters" role="group" aria-label="Filter">
            <button aria-pressed={filter === "chance"} onClick={() => setFilter("chance")}>Aussichtsreich</button>
            <button aria-pressed={filter === "einsteiger"} onClick={() => setFilter("einsteiger")}>Für Einsteiger</button>
            <button aria-pressed={filter === "alle"} onClick={() => setFilter("alle")}>Alle</button>
          </div>
        </div>
        {rows.length ? (
          <ul class="splist">{rows.map(({ species: s, f }) => <SpeciesRow s={s} f={f} date={date} />)}</ul>
        ) : (
          <p class="muted">Gerade ist keine Art aussichtsreich. Unter „Alle“ findest du jede Art mit ihrer Saison.</p>
        )}
        <p class="small muted" style={{ marginTop: "16px" }}>
          „Für Einsteiger“ heißt: Arten ohne tödlich giftige Doppelgänger, die in Pilzkursen oft als erste gelernt werden. Sie ersetzen keine sichere Bestimmung.
        </p>
        <Attribution />
      </main>
    </>
  );
}

export function SpeciesDetail({ id, fc, sel, topbar, load, retry }: { id: string; fc: Forecast | null; sel: number; topbar: ComponentChildren; load: any; retry: () => void }) {
  const s = SPECIES_BY_ID[id];
  if (!s) {
    return (
      <>
        <header class="pagehead">{topbar}<div class="wrap"><h1>Art nicht gefunden</h1></div></header>
        <main class="content wrap"><a class="btn" href="#arten">Zur Artenliste</a></main>
      </>
    );
  }
  const days = fc?.days.map((d) => ({ d, f: d.ranked.find((r) => r.species.id === id)!.f })) ?? [];
  const cur = days[Math.min(sel, days.length - 1)];
  const date = cur?.d.date ?? localToday();
  const month = new Date(date + "T12:00:00").getMonth();
  const max = Math.max(...s.months);
  const deadly = s.lookalikes.filter((l) => l.danger === "toedlich");
  return (
    <>
      <header class="pagehead">
        {topbar}
        <div class="wrap">
          <a href="#arten" style={{ display: "inline-flex", gap: "6px", alignItems: "center", color: "var(--moss-soft)", textDecoration: "none", marginTop: "10px" }}>
            <Icon name="back" size={18} /> Alle Arten
          </a>
          <div class="sp-hero">
            <div class="glyph-big"><Glyph shape={s.shape} cap={CAP_COLOR[s.id]} size={64} /></div>
            <div>
              <h1 style={{ marginTop: 0 }}>{s.name}</h1>
              <div class="latin">{s.latin}</div>
            </div>
          </div>
          {cur && (
            <p>
              {dayLabel(cur.d)}: Index <b class="num" style={{ color: "var(--gold)" }}>{Math.round(cur.f.index)}</b> von 100, {LEVEL_LABEL[level(cur.f.index)].toLowerCase()}. {SEASON_LABEL[seasonState(s, date)]}.
            </p>
          )}
        </div>
      </header>
      <main class="content wrap">
        {load.state === "error" && <div class="err" style={{ marginBottom: "18px" }}>{errorText(load.msg)} <button class="btn" onClick={retry}>Erneut laden</button></div>}
        {deadly.length > 0 && (
          <div class="note" style={{ marginBottom: "24px", background: "light-dark(#fdecea, #3a1d19)", borderColor: "light-dark(#f4c2b8, #5d2a23)" }}>
            <h3 style={{ color: "var(--danger)" }}>Achtung: tödlich giftiger Doppelgänger</h3>
            <p class="small" style={{ margin: 0 }}>
              {s.name} kann mit {deadly.map((d) => d.name).join(" oder ")} verwechselt werden. Nur mit sicherer Bestimmung essen, im Zweifel zur Pilzberatung.
            </p>
          </div>
        )}
        <div class="facts">
          {days.length > 0 && (
            <section class="fact">
              <h3>Chancen in den nächsten 14 Tagen</h3>
              <div class="mini" role="img" aria-label={`Index ${days.map((x) => Math.round(x.f.index)).join(", ")}`}>
                {days.map(({ d, f }) => (
                  <div class={`lv${level(f.index)}` + (d.offset > RELIABLE_DAYS ? " unsure" : "")} style={{ height: `${Math.max(4, f.index)}%`, outline: d.offset === sel ? "2px solid var(--ink)" : undefined }} />
                ))}
              </div>
              <div class="minil">{days.map(({ d }) => <span>{d.offset === 0 ? "H" : weekdayShort(d.date)[0]}</span>)}</div>
            </section>
          )}
          <section class="fact">
            <h3>Saison in Deutschland</h3>
            <div class="months" role="img" aria-label={`Funde je Monat: ${s.months.map((m, i) => `${monthName(i)} ${m}`).join(", ")}`}>
              {s.months.map((m, i) => <div class={i === month ? "now" : ""} style={{ height: `${(m / max) * 100}%` }} />)}
            </div>
            <div class="mlabels">{s.months.map((_, i) => <span>{monthName(i).slice(0, 1)}</span>)}</div>
            <p class="tiny muted" style={{ marginTop: "6px" }}>
              {s.gbifCount.toLocaleString("de-DE")} dokumentierte Funde 2010 bis 2025 (GBIF). Gold: aktueller Monat.
            </p>
          </section>
          <section class="fact">
            <h3>Wo suchen</h3>
            <p>{s.habitat}</p>
            <p class="small muted">{s.substrate}</p>
          </section>
          <section class="fact">
            <h3>Was die Art braucht</h3>
            <ul class="small" style={{ margin: 0, paddingLeft: "18px" }}>
              <li>Temperatur: am liebsten {de1(s.temp[1])} bis {de1(s.temp[2])} °C im Mittel der letzten 14 Tage{cur && !Number.isNaN(cur.f.tMean) ? `, aktuell ${de1(cur.f.tMean)} °C` : ""}.</li>
              <li>{s.growsOn === "holz" ? "Feuchte: wächst an Holz, deshalb zählt die Luftfeuchte der letzten 14 Tage mehr als der Regen." : "Feuchte: wächst am Boden und reagiert auf Regen mit ein bis zwei Wochen Verzögerung."}</li>
              <li>{FROST_TEXT[s.frost]}</li>
            </ul>
          </section>
          <section class="fact">
            <h3>In der Küche</h3>
            <p>{s.kitchen}</p>
            {s.protection && <p><span class="badge prot" style={{ marginLeft: 0 }}>Geschützt</span> {s.protection}</p>}
          </section>
          <section class="fact wide">
            <h3>Verwechslungsgefahr</h3>
            {s.lookalikes.length ? (
              <ul class="look">
                {s.lookalikes.map((l) => (
                  <li>
                    <b>{l.name}</b>
                    <span class={"badge " + l.danger}>{DANGER_LABEL[l.danger]}</span>
                    <div class="small muted" style={{ marginTop: "4px" }}>{l.note}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Keine gefährlichen Doppelgänger bekannt. Trotzdem gilt: nur sicher bestimmte Pilze essen.</p>
            )}
            <p class="small muted" style={{ marginTop: "10px" }}>
              Die Hinweise ersetzen keine Bestimmung. Unsicher? Bring deine Funde zu einer Pilzberatung (Pilzsachverständige der DGfM).
            </p>
          </section>
          <section class="fact wide"><Wildschytz /></section>
        </div>
        <Attribution />
      </main>
    </>
  );
}
