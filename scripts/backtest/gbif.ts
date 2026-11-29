// Schritt 1 des Backtests: Fundmeldungen aller Arten aus GBIF laden und die Orte mit den meisten Funden wählen.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { SPECIES } from "../../src/data/species";

const YEARS = [2022, 2023, 2024, 2025];
const PER_YEAR = 300;
const CELLS = Number(process.env.CELLS ?? 96);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
if (existsSync("bt/occ.json")) { console.log("Funde aus dem Cache"); process.exit(0); }

async function get(url: string): Promise<any> {
  for (let a = 1; a <= 5; a++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(60000) });
      if (r.ok) return await r.json();
      console.log(`  GBIF HTTP ${r.status}`);
    } catch (e) { console.log(`  GBIF Fehler ${(e as Error).name}`); }
    await sleep(5000 * a);
  }
  throw new Error("GBIF nicht erreichbar");
}

const occ: { sp: string; lat: number; lon: number; date: string; cell: string }[] = [];
for (const s of SPECIES) {
  let n = 0;
  for (const y of YEARS) {
    const u = `https://api.gbif.org/v1/occurrence/search?taxon_key=${s.gbifKey}&country=DE&year=${y}&has_coordinate=true&has_geospatial_issue=false&coordinate_uncertainty_in_meters=0,5000&limit=${PER_YEAR}`;
    const j = await get(u);
    await sleep(1500);
    for (const o of j.results ?? []) {
      if (!o.year || !o.month || !o.day) continue;
      const cell = (Math.round(o.decimalLatitude * 5) / 5).toFixed(1) + "," + (Math.round(o.decimalLongitude * 5) / 5).toFixed(1);
      occ.push({ sp: s.id, lat: o.decimalLatitude, lon: o.decimalLongitude, date: `${o.year}-${String(o.month).padStart(2, "0")}-${String(o.day).padStart(2, "0")}`, cell });
      n++;
    }
  }
  console.log(`${s.name}: ${n} Funde`);
}
const count: Record<string, number> = {};
for (const o of occ) count[o.cell] = (count[o.cell] ?? 0) + 1;
const cells = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, CELLS).map((c) => c[0]);
const kept = occ.filter((o) => cells.includes(o.cell));
mkdirSync("bt", { recursive: true });
writeFileSync("bt/occ.json", JSON.stringify(kept));
writeFileSync("bt/cells.json", JSON.stringify(cells));
console.log(`${occ.length} Funde gesamt, ${kept.length} in den ${cells.length} Orten mit den meisten Funden`);
