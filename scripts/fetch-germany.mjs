// Lädt das Wetter für ein Raster über ganz Deutschland und speichert es als public/data/germany.json.
// Läuft nachts in GitHub Actions (siehe .github/workflows/deploy.yml). Lokal: node scripts/fetch-germany.mjs [--grid-only]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { feature } from "topojson-client";

export const STEP_LAT = 0.25; // ca. 28 km
export const STEP_LON = 0.35; // ca. 25 km
const PAST = 42; // 35 Tage Feuchte-Kern plus Reserve
const FUTURE = 16;
const VARS = ["precipitation_sum", "temperature_2m_mean", "temperature_2m_min", "temperature_2m_max", "et0_fao_evapotranspiration", "relative_humidity_2m_mean", "soil_moisture_0_to_7cm_mean"];
const KEYS = ["rain", "tmean", "tmin", "tmax", "et0", "rh", "soil"];
const SCALE = [10, 10, 10, 10, 10, 1, 1000]; // gespeichert als ganze Zahlen

function inRing(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function germanyGrid() {
  const topo = JSON.parse(readFileSync(new URL("../node_modules/world-atlas/countries-50m.json", import.meta.url)));
  const de = feature(topo, topo.objects.countries).features.find((f) => f.id === "276");
  const polys = de.geometry.type === "Polygon" ? [de.geometry.coordinates] : de.geometry.coordinates;
  const inside = (lon, lat) => polys.some((p) => inRing(lon, lat, p[0]) && !p.slice(1).some((h) => inRing(lon, lat, h)));
  const pts = [];
  for (let lat = 47.25; lat <= 55.1; lat += STEP_LAT) {
    for (let lon = 5.85; lon <= 15.1; lon += STEP_LON) {
      const la = +lat.toFixed(3), lo = +lon.toFixed(3);
      // Zelle aufnehmen, wenn Mitte oder eine Ecke in Deutschland liegt
      const probes = [[lo, la], [lo - STEP_LON / 2, la - STEP_LAT / 2], [lo + STEP_LON / 2, la - STEP_LAT / 2], [lo - STEP_LON / 2, la + STEP_LAT / 2], [lo + STEP_LON / 2, la + STEP_LAT / 2]];
      if (probes.some(([x, y]) => inside(x, y))) pts.push([la, lo]);
    }
  }
  return pts;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchChunk(chunk) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${chunk.map((p) => p[0]).join(",")}&longitude=${chunk.map((p) => p[1]).join(",")}` +
    `&daily=${VARS.join(",")}&past_days=${PAST}&forecast_days=${FUTURE}&timezone=Europe%2FBerlin`;
  for (let attempt = 1; attempt <= 6; attempt++) {
    let res;
    try {
      res = await fetch(url, { signal: AbortSignal.timeout(60000) });
    } catch (e) {
      console.log(`  Netzwerkfehler (${e.cause?.code || e.name}), neuer Versuch in ${20 * attempt} s`);
      await sleep(20000 * attempt);
      continue;
    }
    if (res.ok) {
      const j = await res.json();
      return Array.isArray(j) ? j : [j];
    }
    const wait = res.status === 429 ? 65000 : 15000 * attempt;
    console.log(`  HTTP ${res.status}, neuer Versuch in ${wait / 1000} s`);
    await sleep(wait);
  }
  throw new Error("Open-Meteo nicht erreichbar");
}

async function main() {
  const pts = germanyGrid();
  console.log(`${pts.length} Rasterpunkte in Deutschland`);
  if (process.argv.includes("--grid-only")) return;
  const CHUNK = 40; // 40 Orte × ca. 4 Abrufe = 160 je Anfrage, unter 600 pro Minute
  const out = { generated: new Date().toISOString(), stepLat: STEP_LAT, stepLon: STEP_LON, time: null, points: pts, ...Object.fromEntries(KEYS.map((k) => [k, []])) };
  for (let i = 0; i < pts.length; i += CHUNK) {
    const chunk = pts.slice(i, i + CHUNK);
    const res = await fetchChunk(chunk);
    for (const r of res) {
      out.time ??= r.daily.time;
      VARS.forEach((v, n) => out[KEYS[n]].push(r.daily[v].map((x) => (x == null ? null : Math.round(x * SCALE[n])))));
    }
    console.log(`  ${Math.min(i + CHUNK, pts.length)} / ${pts.length}`);
    if (i + CHUNK < pts.length) await sleep(22000);
  }
  mkdirSync("public/data", { recursive: true });
  writeFileSync("public/data/germany.json", JSON.stringify(out));
  console.log("public/data/germany.json geschrieben");
}

if (import.meta.url === `file://${process.argv[1]}`) main().catch((e) => { console.error(e); process.exit(1); });
