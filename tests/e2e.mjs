// End-to-End-Test mit echten, aufgezeichneten Antworten von Open-Meteo (29.11.2026).
// Start: npm run build && node tests/e2e.mjs [--shots]
import { chromium } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";

import { germanyGrid } from "../scripts/fetch-germany.mjs";
const SHOTS = process.argv.includes("--shots");
const fc = JSON.parse(readFileSync("tests/fixtures/forecast-heidelberg-2026-11-29.json", "utf8"));
const geo = readFileSync("tests/fixtures/geocode-heidel.json", "utf8");
const exe = process.env.CHROME || "/usr/bin/google-chrome";

// statischer Server für dist/
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff", ".webmanifest": "application/manifest+json" };
const server = createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  if (p.endsWith("/")) p += "index.html";
  try {
    const body = readFileSync(join("dist", p));
    res.writeHead(200, { "content-type": types[extname(p)] || "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404); res.end("nf");
  }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/`;

// synthetisches Deutschland-Raster aus den echten Heidelberg-Daten, nach Norden kälter und nach Westen nasser
const GRID = germanyGrid();
const enc = (a) => a.map((v) => (v == null ? null : Math.round(v * 10)));
const germany = JSON.stringify({
  generated: "2026-11-29T03:30:00Z", stepLat: 0.25, stepLon: 0.35, time: fc.daily.time, points: GRID,
  rain: GRID.map(([la, lo]) => enc(fc.daily.precipitation_sum.map((v) => v * (0.5 + (15 - lo) / 9)))),
  tmean: GRID.map(([la]) => enc(fc.daily.temperature_2m_mean.map((v) => v + (49.4 - la) * 0.8))),
  tmin: GRID.map(([la, lo]) => enc(fc.daily.temperature_2m_min.map((v) => v + (49.4 - la) * 0.8 + (lo - 10) * 0.3))),
  tmax: GRID.map(([la]) => enc(fc.daily.temperature_2m_max.map((v) => v + (49.4 - la) * 0.8))),
  et0: GRID.map(() => enc(fc.daily.et0_fao_evapotranspiration)),
  rh: GRID.map(() => fc.daily.relative_humidity_2m_mean),
  soil: GRID.map(() => fc.daily.soil_moisture_0_to_7cm_mean.map((v) => (v == null ? null : Math.round(v * 1000)))),
});
let gridCalls = 0;

function gridResponse(url) {
  gridCalls++;
  const n = new URL(url).searchParams.get("latitude").split(",").length;
  return JSON.stringify(Array.from({ length: n }, (_, k) => {
    const f = 0.6 + ((k * 37) % 11) / 10; // unterschiedliche Regenmengen
    return { ...fc, daily: { ...fc.daily, precipitation_sum: fc.daily.precipitation_sum.map((v) => +(v * f).toFixed(1)) } };
  }));
}

const errors = [];
let failed = 0;
const check = (ok, msg) => { if (!ok) { failed++; console.log("FAIL", msg); } else console.log("ok  ", msg); };

const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });

async function newPage(viewport, scheme = "light", mode = "ok") {
  const ctx = await browser.newContext({ serviceWorkers: "block", viewport, deviceScaleFactor: 2, colorScheme: scheme, locale: "de-DE", timezoneId: "Europe/Berlin", geolocation: { latitude: 49.41, longitude: 8.69 }, permissions: ["geolocation"] });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/tile|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.route("https://api.open-meteo.com/**", (r) => {
    if (mode === "fail") return r.fulfill({ status: 503, body: "{}" });
    const u = r.request().url();
    return r.fulfill({ contentType: "application/json", body: u.includes("latitude=") && new URL(u).searchParams.get("latitude").includes(",") ? gridResponse(u) : JSON.stringify(fc) });
  });
  await page.route("**/data/germany.json", (r) => r.fulfill({ contentType: "application/json", body: germany }));
  await page.route("https://geocoding-api.open-meteo.com/**", (r) => r.fulfill({ contentType: "application/json", body: geo }));
  await page.route("https://nominatim.openstreetmap.org/**", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify({ address: { city: "Heidelberg", state: "Baden-Württemberg" } }) }));
  await page.route("https://tile.openstreetmap.org/**", (r) => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#dfe8d8"/><path d="M0 128h256M128 0v256" stroke="#c9d6c2"/></svg>' }));
  return page;
}

const shot = async (page, name) => { if (SHOTS) { mkdirSync("tests/shots", { recursive: true }); await page.screenshot({ path: `tests/shots/${name}.png`, fullPage: true }); } };

for (const [label, vp] of [["mobil", { width: 390, height: 844 }], ["desktop", { width: 1280, height: 900 }]]) {
  const page = await newPage(vp);
  await page.goto(base);
  // Onboarding
  await page.getByText("Wann lohnt sich die Pilzsuche?").waitFor();
  check(true, `${label}: Onboarding sichtbar`);
  await shot(page, `${label}-1-start`);
  await page.getByPlaceholder("Ort oder Postleitzahl suchen").fill("Heidel");
  await page.getByRole("button", { name: /Heidelberg.*Baden-Württemberg/ }).click();
  await page.locator(".verdict h1").waitFor();
  const head = await page.locator(".verdict h1").innerText();
  check(head.length > 5, `${label}: Urteil "${head}"`);
  check((await page.locator(".day").count()) === 14, `${label}: 14 Tage im Pegel`);
  check((await page.locator(".sprow").count()) === 6, `${label}: 6 Arten auf der Startseite`);
  check((await page.getByText("Bodenfeuchte").count()) > 0, `${label}: Begründung sichtbar`);
  const scrollW = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(scrollW <= 0, `${label}: kein horizontales Scrollen (${scrollW}px)`);
  await page.waitForTimeout(900);
  await shot(page, `${label}-2-heute`);
  // anderer Tag
  await page.locator(".day").nth(5).click();
  check((await page.locator(".day").nth(5).getAttribute("aria-pressed")) === "true", `${label}: Tag 6 wählbar`);
  await shot(page, `${label}-3-tag6`);
  await page.locator(".day").nth(0).click();
  // Arten
  await page.goto(base + "#arten");
  await page.locator(".sprow").first().waitFor();
  check((await page.locator(".sprow").count()) >= 3, `${label}: Artenliste`);
  await page.getByRole("button", { name: "Alle", exact: true }).click();
  check((await page.locator(".sprow").count()) === 22, `${label}: alle 22 Arten`);
  await shot(page, `${label}-4-arten`);
  // Detail
  await page.goto(base + "#art-samtfussruebling");
  await page.getByText("tödlich giftiger Doppelgänger").first().waitFor();
  check(true, `${label}: Warnung beim Samtfußrübling`);
  await shot(page, `${label}-5-art`);
  // Karte
  await page.goto(base + "#karte");
  await page.locator(".leaflet-overlay-pane canvas").first().waitFor({ timeout: 10000 });
  await page.getByText(/Deutschland-Raster \(ca. 25 km\) vom/).waitFor();
  check(true, `${label}: Deutschland-Raster geladen`);
  await page.getByRole("button", { name: "Ganz Deutschland" }).click();
  await page.waitForTimeout(800);
  await shot(page, `${label}-6-karte`);
  const wald = page.getByRole("button", { name: "Wald einrechnen" });
  await wald.waitFor({ timeout: 5000 });
  check((await wald.getAttribute("aria-pressed")) === "true" && (await page.getByText("Standort eingerechnet").count()) > 0, `${label}: Wald wird eingerechnet`);
  await wald.click();
  check((await wald.getAttribute("aria-pressed")) === "false" && (await page.getByText("Standort eingerechnet").count()) === 0, `${label}: Wald abschaltbar`);
  await wald.click();
  await page.getByRole("button", { name: "Frost 14 Tage" }).click();
  await page.waitForTimeout(500);
  check((await page.getByText("bis −5 °C").count()) > 0, `${label}: Frost-Ansicht mit Legende`);
  await shot(page, `${label}-6b-frost`);
  await page.getByRole("button", { name: "Pilz-Index" }).click();
  await page.getByRole("button", { name: "Winterpilze" }).click();
  check((await page.getByText("Winterpilze: Austern-Seitling").count()) > 0, `${label}: Winterpilze wählbar`);
  const before = gridCalls;
  await page.locator(".map-btns .btn").nth(1).click();
  for (let t = 0; t < 40 && gridCalls === before; t++) await page.waitForTimeout(250);
  await page.waitForFunction(() => !document.querySelector(".map-status"), null, { timeout: 10000 }).catch(async () => console.log("STATUS:", await page.locator(".map-status").innerText()));
  check(gridCalls > before, `${label}: Feinraster beim Reinzoomen geladen`);
  await page.waitForTimeout(500);
  await shot(page, `${label}-6c-fein`);
  // Wissen
  await page.goto(base + "#wissen");
  await page.getByText("Giftnotruf Freiburg").waitFor();
  check(true, `${label}: Giftnotruf-Liste`);
  await shot(page, `${label}-7-wissen`);
  // Ort wechseln über GPS
  await page.goto(base + "#ort");
  await page.getByRole("button", { name: /Meinen Standort/ }).click();
  await page.locator(".day").first().waitFor();
  check((await page.locator(".place-btn span").first().innerText()).includes("Heidelberg"), `${label}: Standort per GPS`);
  await page.context().close();
}

// Dark Mode
{
  const page = await newPage({ width: 390, height: 844 }, "dark");
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem("pilzwetter.places.v1", JSON.stringify([{ name: "Heidelberg", region: "Baden-Württemberg", lat: 49.4077, lon: 8.6908 }])));
  await page.goto(base + "#heute");
  await page.reload();
  await page.locator(".verdict h1").waitFor();
  await page.waitForTimeout(900);
  await shot(page, "dunkel-heute");
  await page.goto(base + "#art-steinpilz");
  await page.locator(".sp-hero").waitFor();
  await shot(page, "dunkel-art");
  check(true, "Dunkelmodus");
  await page.context().close();
}

// Vorschaubild für Links (og.png)
if (SHOTS) {
  const page = await newPage({ width: 1200, height: 630 });
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem("pilzwetter.places.v1", JSON.stringify([{ name: "Heidelberg", region: "Baden-Württemberg", lat: 49.4077, lon: 8.6908 }])));
  await page.reload();
  await page.locator(".day").first().waitFor();
  await page.waitForTimeout(900);
  await page.screenshot({ path: "tests/shots/og.png" });
  await page.context().close();
}

// Fehlerfall
{
  const page = await newPage({ width: 390, height: 844 }, "light", "fail");
  await page.goto(base);
  await page.evaluate(() => localStorage.setItem("pilzwetter.places.v1", JSON.stringify([{ name: "Heidelberg", region: "", lat: 49.4077, lon: 8.6908 }])));
  await page.reload();
  await page.getByText("Keine Wetterdaten").waitFor();
  check(await page.getByRole("button", { name: "Erneut laden" }).isVisible(), "Fehlerzustand mit Erneut-laden");
  await shot(page, "fehler");
  await page.context().close();
}

check(errors.length === 0, "keine JS-Fehler" + (errors.length ? ": " + errors.slice(0, 3).join(" | ") : ""));
await browser.close();
server.close();
console.log(failed ? `\n${failed} Fehler` : "\nAlle Prüfungen bestanden");
process.exit(failed ? 1 : 0);
