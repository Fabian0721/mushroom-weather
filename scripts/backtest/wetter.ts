// Schritt 2 des Backtests: Wetter der gewählten Orte aus dem Open-Meteo-Archiv der Vorhersagemodelle laden.
// Dieselben Modelle wie in der App, deshalb passen die Schwellen zusammen.
import { readFileSync, writeFileSync } from "node:fs";

const PART = Number(process.env.PART ?? 0), PARTS = Number(process.env.PARTS ?? 1);
const START = process.env.START ?? "2021-11-01", END = process.env.END ?? "2025-11-22";
const VARS = ["precipitation_sum", "temperature_2m_mean", "temperature_2m_min", "temperature_2m_max", "et0_fao_evapotranspiration", "relative_humidity_2m_mean", "soil_moisture_0_to_7cm_mean"];
const KEYS = ["rain", "tmean", "tmin", "tmax", "et0", "rh", "soil"];
const SCALE = [10, 10, 10, 10, 100, 1, 1000];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const all: string[] = JSON.parse(readFileSync("bt/cells.json", "utf8"));
const cells = all.filter((_, i) => i % PARTS === PART);
const out: Record<string, any> = {};
for (let i = 0; i < cells.length; i += 4) {
  const chunk = cells.slice(i, i + 4);
  const url = `https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=${chunk.map((c) => c.split(",")[0]).join(",")}&longitude=${chunk.map((c) => c.split(",")[1]).join(",")}&start_date=${START}&end_date=${END}&daily=${VARS.join(",")}&timezone=Europe%2FBerlin`;
  let done = false;
  for (let a = 1; a <= 12 && !done; a++) {
    let wait = 30000;
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(120000) });
      const j: any = await r.json();
      if (r.ok && !j.error) {
        (Array.isArray(j) ? j : [j]).forEach((d: any, k: number) => {
          const o: any = { time0: d.daily.time[0], n: d.daily.time.length };
          VARS.forEach((v, n) => (o[KEYS[n]] = d.daily[v].map((x: number | null) => (x == null ? null : Math.round(x * SCALE[n])))));
          out[chunk[k]] = o;
        });
        done = true;
        console.log(`Teil ${PART}: ${Math.min(i + 4, cells.length)} / ${cells.length}`);
      } else {
        const reason = String(j.reason ?? r.status);
        console.log(`  ${reason}`);
        if (/daily/i.test(reason)) throw new Error("Tageslimit erreicht");
        wait = /hourly/i.test(reason) ? 12 * 60000 : 65000;
      }
    } catch (e) {
      if ((e as Error).message === "Tageslimit erreicht") throw e;
      console.log(`  Fehler ${(e as Error).name}`);
    }
    if (!done) await sleep(wait);
  }
  if (!done) throw new Error("Wetterabruf gescheitert");
  if (i + 4 < cells.length) await sleep(62000);
}
writeFileSync(`bt/wetter-${PART}.json`, JSON.stringify(out));
