// Waldanteil und Waldtyp je Kartenzelle aus Copernicus Global Land Cover 100 m (2019, Buchhorn et al., Zenodo 3939050).
// Aufruf: node scripts/fetch-forest.mjs <Pfad zur Discrete-Classification-map .tif>
// Schreibt public/data/wald.json: Nadel- und Laubwaldanteil in Prozent je Zelle des Feinrasters (0,06° × 0,09°).
import { fromFile } from "geotiff";
import { mkdirSync, writeFileSync } from "node:fs";

const STEP_LAT = 0.06, STEP_LON = 0.09;
const SOUTH = 47.1, NORTH = 55.2, WEST = 5.7, EAST = 15.2;
const r0 = Math.round(SOUTH / STEP_LAT), r1 = Math.round(NORTH / STEP_LAT);
const c0 = Math.round(WEST / STEP_LON), c1 = Math.round(EAST / STEP_LON);
const rows = r1 - r0 + 1, cols = c1 - c0 + 1;
const NADEL = new Set([111, 113, 121, 123]), LAUB = new Set([112, 114, 122, 124]), MISCH = new Set([115, 116, 125, 126]);

const tiff = await fromFile(process.argv[2]);
const img = await tiff.getImage();
const [ox, oy] = img.getOrigin();
const [rx, ry] = img.getResolution(); // ry negativ
console.log("Bild", img.getWidth(), img.getHeight(), "Ursprung", ox, oy, "Auflösung", rx, ry);
const px = (lon) => Math.round((lon - ox) / rx), py = (lat) => Math.round((lat - oy) / ry);
const x0 = px((c0 - 0.5) * STEP_LON), x1 = px((c1 + 0.5) * STEP_LON);
const yTop = py((r1 + 0.5) * STEP_LAT), yBot = py((r0 - 0.5) * STEP_LAT);
const n = new Float64Array(rows * cols), nadel = new Float64Array(rows * cols), laub = new Float64Array(rows * cols);
const colOf = new Int32Array(x1 - x0);
for (let x = x0; x < x1; x++) colOf[x - x0] = Math.min(cols - 1, Math.max(0, Math.round((ox + (x + 0.5) * rx) / STEP_LON) - c0));
for (let y = yTop; y < yBot; y += 500) {
  const yEnd = Math.min(yBot, y + 500);
  const [d] = await img.readRasters({ window: [x0, y, x1, yEnd] });
  const w = x1 - x0;
  for (let yy = y; yy < yEnd; yy++) {
    const row = Math.min(rows - 1, Math.max(0, Math.round((oy + (yy + 0.5) * ry) / STEP_LAT) - r0));
    for (let xx = 0; xx < w; xx++) {
      const v = d[(yy - y) * w + xx], k = row * cols + colOf[xx];
      n[k]++;
      if (NADEL.has(v)) nadel[k]++;
      else if (LAUB.has(v)) laub[k]++;
      else if (MISCH.has(v)) { nadel[k] += 0.5; laub[k] += 0.5; }
    }
  }
}
const pct = (a) => Array.from(a, (v, k) => (n[k] ? Math.round((100 * v) / n[k]) : 0));
const out = { quelle: "Copernicus Global Land Cover 100 m, 2019 (Buchhorn et al. 2020)", stepLat: STEP_LAT, stepLon: STEP_LON, row0: r0, col0: c0, rows, cols, nadel: pct(nadel), laub: pct(laub) };
mkdirSync("public/data", { recursive: true });
writeFileSync("public/data/wald.json", JSON.stringify(out));
const m = (a) => a.reduce((s, v) => s + v, 0) / a.length;
console.log("WALD Zellen", rows * cols, "Nadel im Mittel", m(out.nadel).toFixed(1), "% Laub", m(out.laub).toFixed(1), "%");
