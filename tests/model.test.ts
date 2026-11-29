import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { auc, DEFAULT_PARAMS, kernel, seasonFactor, trapezoid, correction, type Weather } from "../src/model/core";
import { bestWindow, computeForecast, HORIZON, level, rainSpell, reasons, seasonState } from "../src/model/forecast";
import { SPECIES, SPECIES_BY_ID } from "../src/data/species";

const raw = JSON.parse(readFileSync(new URL("./fixtures/forecast-heidelberg-2026-11-29.json", import.meta.url), "utf8"));
const w: Weather = {
  time: raw.daily.time,
  rain: raw.daily.precipitation_sum,
  tmean: raw.daily.temperature_2m_mean,
  tmin: raw.daily.temperature_2m_min,
  tmax: raw.daily.temperature_2m_max,
  et0: raw.daily.et0_fao_evapotranspiration,
};

describe("Modellbausteine", () => {
  it("Feuchte-Kern summiert sich zu 1 und hat sein Maximum nach etwa 1 bis 2 Wochen", () => {
    const k = kernel(DEFAULT_PARAMS);
    expect(k.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
    const peak = k.indexOf(Math.max(...k));
    expect(peak).toBeGreaterThanOrEqual(7);
    expect(peak).toBeLessThanOrEqual(16);
  });

  it("Temperatur-Trapez", () => {
    expect(trapezoid(12, [5, 9, 18, 25])).toBe(1);
    expect(trapezoid(5, [5, 9, 18, 25])).toBe(0);
    expect(trapezoid(7, [5, 9, 18, 25])).toBeCloseTo(0.5);
    expect(trapezoid(NaN, [5, 9, 18, 25])).toBe(0);
  });

  it("Saison-Faktor folgt den Funddaten", () => {
    const stein = SPECIES_BY_ID.steinpilz;
    expect(seasonFactor(stein.months, "2026-10-01")).toBeGreaterThan(0.8);
    expect(seasonFactor(stein.months, "2026-03-15")).toBeLessThan(0.05);
    const morchel = SPECIES_BY_ID.morchel;
    expect(seasonFactor(morchel.months, "2026-04-15")).toBeGreaterThan(0.9);
  });

  it("Frost bremst, außer bei Winterarten", () => {
    const cold: Weather = { time: ["a", "b", "c"], rain: [0, 0, 0], tmean: [0, 0, 0], tmin: [-5, 3, 3], tmax: [2, 6, 6], et0: [0, 0, 0] };
    expect(correction(cold, 2, false)).toBeLessThan(0.1); // Frost vor 2 Tagen reicht
    const light: Weather = { ...cold, tmin: [-0.5, 3, 3] };
    expect(correction(light, 2, false)).toBeGreaterThan(0.5);
    expect(correction(cold, 2, true)).toBe(1);
  });

  it("AUC", () => {
    expect(auc([3, 4, 5], [0, 1, 2])).toBe(1);
    expect(auc([0, 1], [0, 1])).toBe(0.5);
  });
});

describe("Prognose mit echten Daten (Heidelberg, 29.11.2026)", () => {
  const fc = computeForecast(w, "2026-11-29");

  it("liefert 14 Tage ab heute", () => {
    expect(fc.days).toHaveLength(HORIZON);
    expect(fc.days[0].date).toBe("2026-11-29");
    for (const d of fc.days) {
      expect(d.index).toBeGreaterThanOrEqual(0);
      expect(d.index).toBeLessThanOrEqual(100);
      expect(d.ranked).toHaveLength(SPECIES.length);
    }
  });

  it("Ende November liegen Spätherbst- und Winterarten vorn", () => {
    const top = fc.days[0].ranked.slice(0, 5).map((r) => r.species.id);
    expect(top.some((id) => ["samtfussruebling", "austernseitling", "judasohr", "violetter-roetelritterling", "hallimasch"].includes(id))).toBe(true);
    expect(top).not.toContain("morchel");
  });

  it("findet die Regenphase vom 15. bis 20. November", () => {
    const s = rainSpell(w, fc.days[0].i)!;
    expect(s.from).toBe("2026-11-15");
    expect(s.mm).toBeGreaterThan(30);
  });

  it("nach Frost unter −2 °C sind normale Speisepilze fast bei null", () => {
    const d = fc.days.find((x) => x.frost <= -2)!;
    for (const r of d.ranked.filter((r) => !r.species.frostTolerant)) expect(r.f.index).toBeLessThan(8);
  });

  it("erklärt Frost, wenn es friert", () => {
    const frosty = fc.days.find((d) => d.frost <= -1)!;
    expect(frosty).toBeTruthy();
    expect(reasons(frosty, w).map((r) => r.key)).toContain("frost");
  });

  it("bestes Fenster und Stufen", () => {
    const win = bestWindow(fc.days);
    if (win) expect(win.from.offset).toBeLessThanOrEqual(win.to.offset);
    expect(level(70)).toBe(4);
    expect(level(5)).toBe(0);
  });

  it("Saisonstatus", () => {
    expect(seasonState(SPECIES_BY_ID.samtfussruebling, "2026-12-01")).toBe("haupt");
    expect(seasonState(SPECIES_BY_ID.morchel, "2026-12-01")).toBe("neben");
  });
});
