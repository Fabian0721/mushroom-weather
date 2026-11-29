// Schritt 2 des Backtests: Wetter der gewählten Orte laden.
// Quelle ist das Open-Meteo-Archiv der Vorhersagemodelle (dieselben Modelle wie in der App), jahresweise abgerufen.
// Antwortet es für einen Zeitraum nicht, springt das Reanalyse-Archiv ein.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const PART = Number(process.env.PART ?? 0), PARTS = Number(process.env.PARTS ?? 1);
const SPANS = [["2021-11-01", "2022-12-31"], ["2023-01-01", "2023-12-31"], ["2024-01-01", "2024-12-31"], ["2025-01-01", "2025-11-22"]];
const VARS = ["precipitation_sum", "temperature_2m_mean", "temperature_2m_min", "temperature_2m_max", "et0_fao_evapotranspiration", "relative_humidity_2m_mean", "soil_moisture_0_to_7cm_mean"];
const KEYS = ["rain", "tmean", "tmin", "tmax", "et0", "rh", "soil"];
const SCALE = [10, 10, 10, 10, 100, 1, 1000];
const HOSTS = ["https://historical-forecast-api.open-meteo.com/v1/forecast", "https://archive-api.open-meteo.com/v1/archive"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const file = `bt/wetter-${PART}.json`;
if (existsSync(file)) { console.log("Wetter aus dem Cache"); process.exit(0); }

let fallbacks = 0;
async function load(chunk: string[], from: string, to: string): Promise<any[]> {
  const q = `?latitude=${chunk.map((c) => c.split(",")[0]).join(",")}&longitude=${chunk.map((c) => c.split(",")[1]).join(",")}&start_date=${from}&end_date=${to}&daily=${VARS.join(",")}&timezone=Europe%2FBerlin`;
  for (let a = 0; a < 8; a++) {
    const host = HOSTS[a < 3 ? 0 : 1];
    let wait = 20000;
    try {
      const r = await fetch(host + q, { signal: AbortSignal.timeout(60000) });
      const j: any = await r.json();
      if (r.ok && !j.error) { if (a >= 3) fallbacks++; return Array.isArray(j) ? j : [j]; }
      const reason = String(j.reason ?? r.status);
      console.log(`  ${reason}`);
      if (/daily/i.test(reason)) throw new Error("Tageslimit erreicht");
      wait = /hourly/i.test(reason) ? 12 * 60000 : 65000;
    } catch (e) {
      if ((e as Error).message === "Tageslimit erreicht") throw e;
      console.log(`  Fehler ${(e as Error).name} (${from}, Versuch ${a + 1})`);
    }
    await sleep(wait);
  }
  throw new Error("Wetterabruf gescheitert");
}

const all: string[] = JSON.parse(readFileSync("bt/cells.json", "utf8"));
const cells = all.filter((_, i) => i % PARTS === PART);
const out: Record<string, any> = {};
for (let i = 0; i < cells.length; i += 4) {
  const chunk = cells.slice(i, i + 4);
  for (const c of chunk) out[c] = { time0: SPANS[0][0], n: 0, ...Object.fromEntries(KEYS.map((k) => [k, []])) };
  for (const [from, to] of SPANS) {
    const res = await load(chunk, from, to);
    res.forEach((d, k) => {
      const o = out[chunk[k]];
      o.n += d.daily.time.length;
      VARS.forEach((v, n) => o[KEYS[n]].push(...d.daily[v].map((x: number | null) => (x == null ? null : Math.round(x * SCALE[n])))));
    });
    await sleep(13000);
  }
  console.log(`Teil ${PART}: ${Math.min(i + 4, cells.length)} / ${cells.length}`);
}
console.log(`Ersatzquelle genutzt: ${fallbacks} mal`);
writeFileSync(file, JSON.stringify(out));
