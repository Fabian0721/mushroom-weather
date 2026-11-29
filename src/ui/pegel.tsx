import { level, RELIABLE_DAYS, weekdayShort, dayNum, type DayForecast, dayLabel } from "../model/forecast";

/** Der Pilzpegel: 14 Tage als Reihe von Pilzen. Stielhöhe und Hutfarbe zeigen den Index. */
export function Pegel({ days, sel, onSelect, grow }: { days: DayForecast[]; sel: number; onSelect: (o: number) => void; grow?: boolean }) {
  return (
    <div class={"pegel" + (grow ? " grow" : "")} role="group" aria-label="Pilz-Index der nächsten 14 Tage">
      <div class="wrap">
        <div class="pegel-row">
          {days.map((d, n) => {
            const v = Math.round(d.index);
            const lv = level(d.index);
            return (
              <button
                key={d.date}
                class={`day lv${lv}` + (d.offset > RELIABLE_DAYS ? " unsure" : "")}
                aria-pressed={d.offset === sel}
                aria-label={`${dayLabel(d)}, ${dayNum(d.date)}.: Pilz-Index ${v}${d.offset > RELIABLE_DAYS ? ", unsichere Vorhersage" : ""}`}
                onClick={() => onSelect(d.offset)}
                style={{ "--n": n } as any}
              >
                <span class="v">{v}</span>
                <span class="shroom">
                  <span class="cap" />
                  <span class="stem" style={{ "--p": Math.max(4, d.index) } as any} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div class="ground" />
      <div class="soil">
        <div class="wrap">
          <div class="labels" aria-hidden="true">
            {days.map((d) => (
              <span key={d.date} class={d.offset === sel ? "sel" : ""}>
                <b>{weekdayShort(d.date)}</b>
                {d.offset === 0 ? "heute" : dayNum(d.date) + "."}
              </span>
            ))}
          </div>
          <div class="pegel-note">
            <span>Tippe auf einen Tag für Details.</span>
            <span>Gestrichelt: Wetter noch unsicher</span>
          </div>
        </div>
      </div>
    </div>
  );
}
