import type { Place } from "./api/openmeteo";

const KEY = "pilzwetter.places.v1";

export function loadPlaces(): Place[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((p) => typeof p?.lat === "number" && typeof p?.lon === "number") : [];
  } catch {
    return [];
  }
}

export function savePlaces(list: Place[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 8)));
  } catch {
    /* privater Modus: dann eben ohne Merken */
  }
}

export function samePlace(a: Place, b: Place) {
  return Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lon - b.lon) < 0.01;
}
