import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Place } from "../api/openmeteo";
import { fetchGrid } from "../api/openmeteo";
import type { Weather } from "../model/core";
import { dateLong, dayLabel, level, LEVEL_LABEL, localToday, overallAt, type Forecast } from "../model/forecast";
import { DayPicker } from "./species";
import { Attribution } from "./shared";
import { errorText } from "../app";

const N = 5; // 5 × 5 Raster
const DLAT = 0.09; // ca. 10 km
const DLON = 0.13;
const COLORS = ["#6f8b74", "#b9b98f", "#e6cf7d", "#efb53b", "#f7a20d"];

const cache = new Map<string, Weather[]>();

function gridPoints(p: Place): [number, number][] {
  const pts: [number, number][] = [];
  const h = (N - 1) / 2;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) pts.push([p.lat + (h - r) * DLAT, p.lon + (c - h) * DLON]);
  return pts;
}

export function MapView({ place, sel, setSel, fc, topbar }: { place: Place; sel: number; setSel: (n: number) => void; fc: Forecast | null; topbar: ComponentChildren }) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const layerRef = useRef<any>(null);
  const [grid, setGrid] = useState<Weather[] | null>(null);
  const [status, setStatus] = useState<string>("Lade Karte …");
  const [ready, setReady] = useState(false);
  const key = `${place.lat.toFixed(3)},${place.lon.toFixed(3)}`;
  const points = gridPoints(place);

  // Karte anlegen
  useEffect(() => {
    let dead = false;
    (async () => {
      const [mod] = await Promise.all([import("leaflet"), import("leaflet/dist/leaflet.css")]);
      const L = mod.default;
      if (dead || !box.current) return;
      const map = L.map(box.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, zoomSnap: 0.25 });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 17,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>-Mitwirkende',
      }).addTo(map);
      const bounds: [number, number][] = [
        [place.lat - (N / 2) * DLAT, place.lon - (N / 2) * DLON],
        [place.lat + (N / 2) * DLAT, place.lon + (N / 2) * DLON],
      ];
      map.fitBounds(bounds, { padding: [6, 6] });
      requestAnimationFrame(() => {
        if (dead) return;
        map.invalidateSize();
        map.fitBounds(bounds, { padding: [6, 6] });
      });
      L.circleMarker([place.lat, place.lon], { radius: 7, color: "#fff", weight: 3, fillColor: "#23402f", fillOpacity: 1 })
        .addTo(map)
        .bindTooltip(place.name);
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = { map, L };
      setReady(true);
      setStatus((s) => (s === "Lade Karte …" ? "Lade Wetter für die Umgebung …" : s));
    })();
    return () => {
      dead = true;
      mapRef.current?.map.remove();
      mapRef.current = null;
      setReady(false);
    };
  }, [key]);

  // Wetter für das Raster
  useEffect(() => {
    if (cache.has(key)) { setGrid(cache.get(key)!); return; }
    const ctl = new AbortController();
    setGrid(null);
    fetchGrid(points, ctl.signal)
      .then((g) => { cache.set(key, g); setGrid(g); })
      .catch((e) => { if (e.name !== "AbortError") setStatus(errorText(e.message)); });
    return () => ctl.abort();
  }, [key]);

  // Raster zeichnen
  const today = fc?.days[0]?.date ?? localToday();
  useEffect(() => {
    const m = mapRef.current;
    if (!m || !grid) return;
    const { L } = m;
    const layer = layerRef.current;
    layer.clearLayers();
    grid.forEach((w, n) => {
      let i0 = w.time.indexOf(today);
      if (i0 < 0) i0 = 45;
      const i = Math.min(i0 + sel, w.time.length - 1);
      const v = overallAt(w, i);
      const lv = level(v);
      const [la, lo] = points[n];
      L.rectangle(
        [[la - DLAT / 2, lo - DLON / 2], [la + DLAT / 2, lo + DLON / 2]],
        { stroke: true, color: "#ffffff", weight: 1, opacity: 0.6, fillColor: COLORS[lv], fillOpacity: 0.5 },
      )
        .bindTooltip(`<b>${Math.round(v)}</b> von 100, ${LEVEL_LABEL[lv]}`, { direction: "center", className: "celltip" })
        .addTo(layer);
    });
    setStatus("");
  }, [grid, sel, today, ready]);

  const d = fc?.days[sel];
  return (
    <>
      <header class="pagehead">
        {topbar}
        <div class="wrap">
          <h1>Pilzwetter in der Umgebung</h1>
          <p>
            Pilz-Index im Umkreis von etwa 25 km um {place.name}
            {d ? `, ${dayLabel(d).toLowerCase() === "heute" ? "heute" : dayLabel(d)} ${dateLong(d.date)}` : ""}. Je wärmer die Farbe, desto besser die Bedingungen.
          </p>
        </div>
      </header>
      <main class="content wrap">
        <div class="maptools">
          {fc && <DayPicker fc={fc} sel={sel} setSel={setSel} />}
          <div class="legend" aria-label="Legende">
            {COLORS.map((c, i) => (
              <span><i style={{ "--c": c } as any} />{LEVEL_LABEL[i as 0]}</span>
            ))}
          </div>
        </div>
        <div class="mapbox">
          <div ref={box} style={{ position: "absolute", inset: 0 }} />
          {status && <div class="map-status" role="status">{status}</div>}
        </div>
        <p class="small muted" style={{ marginTop: "12px" }}>
          Die Karte zeigt Wetterbedingungen in Rasterfeldern von etwa 10 km, keine Fundstellen. Ob Pilze wachsen, hängt vor Ort vor allem vom Wald ab:
          Achte auf Baumarten, Boden und Schutzgebiete. In Naturschutzgebieten ist Sammeln verboten.
        </p>
        <Attribution />
      </main>
    </>
  );
}
