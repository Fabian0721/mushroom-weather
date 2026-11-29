import type { Habitat } from "../data/traits";

/** Anteil der Fläche einer Kartenzelle (0 bis 1) */
export interface Wald {
  nadel: number;
  laub: number;
}

/** Fläche, die für die Art überhaupt in Frage kommt (0 bis 1) */
export function habitatShare(h: Habitat, w: Wald): number {
  const wald = Math.min(1, w.nadel + w.laub);
  return h === "nadel" ? w.nadel : h === "laub" ? w.laub : h === "beide" ? wald : 1 - wald;
}

/**
 * Standort-Faktor für die Karte (0,2 bis 1): Wo der passende Wald fehlt, nützt das beste Wetter wenig.
 * Ab 30 % passendem Wald (Wiesenarten: 50 % offene Fläche) gilt die Zelle als voll geeignet.
 * Das ist eine Plausibilitäts-Gewichtung, sie ist nicht an Funddaten kalibriert.
 */
export function standortFactor(h: Habitat, w: Wald): number {
  const full = h === "offen" ? 0.5 : 0.3;
  return 0.2 + 0.8 * Math.min(1, habitatShare(h, w) / full);
}
