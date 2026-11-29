import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Place } from "../api/openmeteo";
import { fetchGrid } from "../api/openmeteo";
import { loadGermany, type GermanyData } from "../api/germany";
import { loadWald, type WaldData } from "../api/wald";
import type { Wald } from "../model/standort";
import type { Weather } from "../model/core";
import { dateLong, dayLabel, frostStats, level, LEVEL_LABEL, localToday, mapIndex, type Forecast, type MapMode } from "../model/forecast";
import { SPECIES } from "../data/species";
import { DayPicker } from "./species";
import { Attribution } from "./shared";
import { errorText } from "../app";

// Ampel: rot = kaum Chancen, gelb = mäßig, dunkelgrün = sehr gut
const COLORS = ["#d73b2f", "#f08a3c", "#f5d04a", "#7cb85c", "#1d6b35"];
const FROST = [
  { color: "#cfe3f7", label: "bis −2 °C", lo: -2 },
  { color: "#84b9f3", label: "bis −5 °C", lo: -5 },
  { color: "#2370cd", label: "bis −10 °C", lo: -10 },
  { color: "#0e3d7e", label: "kälter", lo: -99 },
];
const frostColor = (min: number) => (min >= 0 ? null : FROST.find((f) => min > f.lo)?.color ?? FROST[3].color);

// Feinraster beim Reinzoomen, live gerechnet
const FINE_LAT = 0.06; // ca. 7 km
const FINE_LON = 0.09;
const FINE_ZOOM = 10;
const MAX_FINE = 100;
const fineCache = new Map<string, Weather>();
const fineKey = (la: number, lo: number) => `${la.toFixed(3)},${lo.toFixed(3)}`;

type View = "index" | "frost";

export function MapView({ place, sel, setSel, fc, topbar }: { place: Place; sel: number; setSel: (n: number) => void; fc: Forecast | null; topbar: ComponentChildren }) {
  const box = useRef<HTMLDivElement>(null);
  const M = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const [de, setDe] = useState<GermanyData | null | undefined>(undefined);
  const [view, setView] = useState<View>("index");
  const [mode, setMode] = useState<MapMode>("alle");
  const [wald, setWald] = useState<WaldData | null>(null);
  const [useWald, setUseWald] = useState(true);
  const [zoom, setZoom] = useState(8);
  const [fineTick, setFineTick] = useState(0);
  const [status, setStatus] = useState("");

  // Karte anlegen
  useEffect(() => {
    let dead = false;
    (async () => {
      const [mod] = await Promise.all([import("leaflet"), import("leaflet/dist/leaflet.css")]);
      const L = mod.default;
      if (dead || !box.current) return;
      const map = L.map(box.current, { zoomControl: true, scrollWheelZoom: true, zoomSnap: 0.5, preferCanvas: true, minZoom: 5, maxZoom: 13 });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 17,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>-Mitwirkende',
      }).addTo(map);
      map.setView([place.lat, place.lon], 8);
      const renderer = L.canvas({ padding: 0.3 });
      const coarse = L.layerGroup().addTo(map);
      const fine = L.layerGroup().addTo(map);
      L.circleMarker([place.lat, place.lon], { radius: 7, color: "#fff", weight: 3, fillColor: "#23402f", fillOpacity: 1, renderer }).addTo(map).bindTooltip(place.name);
      map.on("zoomend moveend", () => { setZoom(map.getZoom()); setFineTick((t) => t + 1); });
      M.current = { map, L, renderer, coarse, fine };
      setReady(true);
      requestAnimationFrame(() => !dead && map.invalidateSize());
    })();
    return () => {
      dead = true;
      M.current?.map.remove();
      M.current = null;
      setReady(false);
    };
  }, [place.lat, place.lon]);

  useEffect(() => { loadGermany().then(setDe); loadWald().then(setWald); }, []);

  const today = fc?.days[0]?.date ?? localToday();
  const dayIdx = (w: Weather) => {
    const t0 = w.time.indexOf(today);
    return t0 < 0 ? -1 : t0 + sel < w.time.length ? t0 + sel : -1;
  };

  const fmt = (n: number) => n.toLocaleString("de-DE", { maximumFractionDigits: 1 });
  const pct = (v: number) => Math.round(v * 100);
  const tip = (w: Weather, i: number, f: Wald | null) => {
    const fr = frostStats(w, i);
    const frostTxt = fr.frostDays ? `${fr.frostDays} Frosttage, tiefster Wert ${fmt(fr.min)} °C` : "kein Frost in 14 Tagen";
    if (view === "frost") return frostTxt;
    const v = mapIndex(w, i, mode, useWald ? f : null);
    const waldTxt = f ? `<br>Wald ${pct(f.nadel + f.laub)} % (Nadel ${pct(f.nadel)} %, Laub ${pct(f.laub)} %)` : "";
    return `<b>${Math.round(v)}</b> von 100, ${LEVEL_LABEL[level(v)]}<br>${frostTxt}${waldTxt}`;
  };

  const style = (w: Weather, i: number, opacity: number, f: Wald | null) => {
    if (view === "frost") {
      const c = frostColor(frostStats(w, i).min);
      return c ? { fillColor: c, fillOpacity: Math.min(0.75, opacity + 0.1) } : { fillColor: "#ffffff", fillOpacity: 0.05 };
    }
    return { fillColor: COLORS[level(mapIndex(w, i, mode, useWald ? f : null))], fillOpacity: opacity };
  };

  // Deutschland-Raster
  useEffect(() => {
    const m = M.current;
    if (!m || !de) return;
    m.coarse.clearLayers();
    const fineOn = zoom >= FINE_ZOOM;
    de.weather.forEach((w, n) => {
      const i = dayIdx(w);
      if (i < 0) return;
      const [la, lo] = de.points[n];
      const f = wald?.at(la, lo, de.stepLat, de.stepLon) ?? null;
      m.L.rectangle([[la - de.stepLat / 2, lo - de.stepLon / 2], [la + de.stepLat / 2, lo + de.stepLon / 2]], {
        renderer: m.renderer, stroke: !fineOn, color: "#ffffff", weight: 0.6, opacity: 0.5, ...style(w, i, fineOn ? 0.18 : 0.55, f),
      }).bindTooltip(tip(w, i, f), { sticky: true }).addTo(m.coarse);
    });
  }, [ready, de, sel, today, view, mode, wald, useWald, zoom >= FINE_ZOOM]);

  // Feinraster beim Reinzoomen
  useEffect(() => {
    const m = M.current;
    if (!m) return;
    if (zoom < FINE_ZOOM) { m.fine.clearLayers(); setStatus(""); return; }
    const b = m.map.getBounds();
    const pts: [number, number][] = [];
    for (let la = Math.floor(b.getSouth() / FINE_LAT) * FINE_LAT; la <= b.getNorth() + FINE_LAT / 2; la += FINE_LAT)
      for (let lo = Math.floor(b.getWest() / FINE_LON) * FINE_LON; lo <= b.getEast() + FINE_LON / 2; lo += FINE_LON) pts.push([+la.toFixed(3), +lo.toFixed(3)]);
    const draw = () => {
      m.fine.clearLayers();
      for (const [la, lo] of pts) {
        const w = fineCache.get(fineKey(la, lo));
        if (!w) continue;
        const i = dayIdx(w);
        if (i < 0) continue;
        const f = wald?.at(la, lo, FINE_LAT, FINE_LON) ?? null;
        m.L.rectangle([[la - FINE_LAT / 2, lo - FINE_LON / 2], [la + FINE_LAT / 2, lo + FINE_LON / 2]], {
          renderer: m.renderer, stroke: true, color: "#ffffff", weight: 0.5, opacity: 0.6, ...style(w, i, 0.55, f),
        }).bindTooltip(tip(w, i, f), { sticky: true }).addTo(m.fine);
      }
    };
    const missing = pts.filter(([la, lo]) => !fineCache.has(fineKey(la, lo)));
    draw();
    if (!missing.length) { setStatus(""); return; }
    if (missing.length > MAX_FINE) { setStatus("Für das Feinraster etwas näher heranzoomen."); return; }
    const ctl = new AbortController();
    const t = setTimeout(() => {
      setStatus("Feinraster wird berechnet …");
      const chunks: [number, number][][] = [];
      for (let k = 0; k < missing.length; k += 50) chunks.push(missing.slice(k, k + 50));
      (async () => {
        for (const c of chunks) {
          const ws = await fetchGrid(c, ctl.signal);
          ws.forEach((w, n) => fineCache.set(fineKey(c[n][0], c[n][1]), w));
          draw();
        }
      })()
        .then(() => setStatus(""))
        .catch((e) => { if (e.name !== "AbortError") setStatus(errorText(e.message)); });
    }, 600);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [ready, fineTick, sel, today, view, mode, wald, useWald]);

  const d = fc?.days[sel];
  const allDe = () => M.current?.map.fitBounds([[47.2, 5.8], [55.1, 15.1]]);
  const home = () => M.current?.map.setView([place.lat, place.lon], 11);
  const stand = de ? new Date(de.generated).toLocaleString("de-DE", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
  const when = d ? (d.offset === 0 ? "heute" : `${dayLabel(d)}, ${dateLong(d.date)}`) : "heute";

  return (
    <>
      <header class="pagehead">
        {topbar}
        <div class="wrap">
          <h1>Pilzkarte Deutschland</h1>
          <p>
            {view === "frost" ? `Wo es in den 14 Tagen bis ${when} Frost gab.` : `Wo die Bedingungen ${when} am besten sind.`} Zoom hinein, dann rechnet die Karte für deinen
            Ausschnitt ein feineres Raster von etwa 7 km.
          </p>
        </div>
      </header>
      <main class="content wrap">
        <div class="maptools">
          {fc && <DayPicker fc={fc} sel={sel} setSel={setSel} />}
          <div class="ctlrow">
            <div class="filters" role="group" aria-label="Anzeige" style={{ margin: 0 }}>
              <button aria-pressed={view === "index"} onClick={() => setView("index")}>Pilz-Index</button>
              <button aria-pressed={view === "frost"} onClick={() => setView("frost")}>Frost 14 Tage</button>
            </div>
            {view === "index" && (
              <div class="filters" role="group" aria-label="Pilze" style={{ margin: 0 }}>
                <button aria-pressed={mode === "alle"} onClick={() => setMode("alle")}>Alle Speisepilze</button>
                <button aria-pressed={mode === "winter"} onClick={() => setMode("winter")}>Winterpilze</button>
                <label class="select">
                  <span class="sr">Einzelne Art</span>
                  <select value={mode === "alle" || mode === "winter" ? "" : mode} onChange={(e) => { const v = (e.target as HTMLSelectElement).value; setMode(v || "alle"); }}>
                    <option value="">Einzelne Art …</option>
                    {SPECIES.map((s) => <option value={s.id}>{s.name}</option>)}
                  </select>
                </label>
              </div>
            )}
            {view === "index" && wald && (
              <div class="filters" role="group" aria-label="Standort" style={{ margin: 0 }}>
                <button aria-pressed={useWald} onClick={() => setUseWald(!useWald)}>Wald einrechnen</button>
              </div>
            )}
          </div>
          <div class="legend" aria-label="Legende">
            {view === "index"
              ? COLORS.map((c, i) => <span><i style={{ "--c": c } as any} />{LEVEL_LABEL[i as 0]}</span>)
              : [<span><i style={{ "--c": "#ffffff", outline: "1px solid var(--line)" } as any} />kein Frost</span>, ...FROST.map((f) => <span><i style={{ "--c": f.color } as any} />{f.label}</span>)]}
            {view === "index" && mode === "winter" && <span>Winterpilze: Austern-Seitling, Samtfußrübling, Judasohr</span>}
            {view === "index" && mode === "alle" && <span>Alle Speisepilze ohne Winterpilze. Frost unter −2 °C in den letzten 14 Tagen drückt Röhrlinge und die meisten Herbstpilze stark.</span>}
            {view === "index" && wald && useWald && <span>Standort eingerechnet: Wo der passende Wald fehlt (Nadel- oder Laubwald je nach Art), sinkt der Index.</span>}
          </div>
        </div>
        <div class="mapbox">
          <div ref={box} style={{ position: "absolute", inset: 0 }} />
          <div class="map-btns">
            <button class="btn" onClick={allDe}>Ganz Deutschland</button>
            <button class="btn" onClick={home}>{place.name}</button>
          </div>
          {(status || !de) && (
            <div class="map-status" role="status">
              {status || (de === undefined ? "Lade Deutschland-Daten …" : "Deutschland-Daten noch nicht verfügbar. Zoom hinein für das Feinraster.")}
            </div>
          )}
        </div>
        <p class="small muted" style={{ marginTop: "12px" }}>
          Die Karte zeigt Wetter und Waldanteil, keine Fundstellen. Vor Ort entscheiden Baumarten, Boden und Alter des Waldes.{wald && " Walddaten: Copernicus Global Land Cover 100 m (2019)."} In
          Naturschutzgebieten ist Sammeln verboten.{stand && ` Deutschland-Raster (ca. 25 km) vom ${stand} Uhr, wird jede Nacht neu berechnet.`}
        </p>
        <Attribution />
      </main>
    </>
  );
}
