import { useEffect, useMemo, useState, useCallback } from "preact/hooks";
import { fetchForecast, type ForecastWeather, type Place } from "./api/openmeteo";
import { computeForecast, type Forecast } from "./model/forecast";
import { loadPlaces, savePlaces, samePlace } from "./store";
import { Icon, Logo } from "./ui/glyph";
import { Today } from "./views/today";
import { SpeciesList, SpeciesDetail } from "./views/species";
import { MapView } from "./views/map";
import { Knowledge } from "./views/knowledge";
import { Picker } from "./views/picker";

export type Route = { name: "heute" | "arten" | "art" | "karte" | "wissen" | "ort"; id?: string; anchor?: string };

function parseHash(): Route {
  const h = location.hash.replace(/^#/, "");
  if (h.startsWith("art-")) return { name: "art", id: h.slice(4) };
  if (h.startsWith("wissen-")) return { name: "wissen", anchor: h };
  if (["arten", "karte", "wissen", "ort"].includes(h)) return { name: h as Route["name"] };
  return { name: "heute" };
}

export function go(hash: string) {
  if (location.hash !== "#" + hash) location.hash = hash;
  else window.dispatchEvent(new HashChangeEvent("hashchange"));
}

type Load = { state: "idle" } | { state: "loading" } | { state: "error"; msg: string } | { state: "ok"; weather: ForecastWeather; fc: Forecast; at: number };

const NAV: { name: Route["name"]; label: string; icon: string }[] = [
  { name: "heute", label: "Heute", icon: "heute" },
  { name: "arten", label: "Arten", icon: "arten" },
  { name: "karte", label: "Karte", icon: "karte" },
  { name: "wissen", label: "Wissen", icon: "wissen" },
];

export function errorText(msg: string) {
  if (msg === "offline") return "Keine Verbindung zum Wetterdienst. Prüfe deine Internetverbindung und versuche es erneut.";
  if (msg === "limit") return "Der Wetterdienst ist gerade ausgelastet. Bitte in einer Minute erneut versuchen.";
  return "Die Wetterdaten konnten nicht geladen werden. Bitte erneut versuchen.";
}

export function App() {
  const [route, setRoute] = useState<Route>(parseHash());
  const [places, setPlaces] = useState<Place[]>(loadPlaces());
  const place = places[0] ?? null;
  const [load, setLoad] = useState<Load>({ state: "idle" });
  const [sel, setSel] = useState(0);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const on = () => {
      setRoute(parseHash());
      const a = parseHash().anchor;
      if (a) setTimeout(() => document.getElementById(a)?.scrollIntoView(), 30);
      else window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  useEffect(() => {
    if (!place) return;
    const ctl = new AbortController();
    setLoad({ state: "loading" });
    fetchForecast(place.lat, place.lon, ctl.signal)
      .then((weather) => {
        setLoad({ state: "ok", weather, fc: computeForecast(weather), at: Date.now() });
      })
      .catch((e) => {
        if (e.name !== "AbortError") setLoad({ state: "error", msg: e.message });
      });
    return () => ctl.abort();
  }, [place?.lat, place?.lon, reload]);

  // Nach längerer Pause im Hintergrund neu laden
  useEffect(() => {
    const vis = () => {
      if (document.visibilityState === "visible" && load.state === "ok" && Date.now() - load.at > 30 * 60e3) setReload((r) => r + 1);
    };
    document.addEventListener("visibilitychange", vis);
    return () => document.removeEventListener("visibilitychange", vis);
  }, [load]);

  const choose = useCallback((p: Place) => {
    setPlaces((old) => {
      const next = [p, ...old.filter((o) => !samePlace(o, p))];
      savePlaces(next);
      return next;
    });
    setSel(0);
    go("heute");
  }, []);

  const removePlace = useCallback((p: Place) => {
    setPlaces((old) => {
      const next = old.filter((o) => !samePlace(o, p));
      savePlaces(next);
      return next;
    });
  }, []);

  const retry = () => setReload((r) => r + 1);

  if (!place && route.name === "wissen") {
    return (
      <div class="app" style={{ paddingBottom: 0 }}>
        <Knowledge topbar={<div class="wrap topbar"><a class="brand" href="#ort"><Logo /><span>Pilzwetter</span></a><a class="place-btn" href="#ort"><Icon name="pin" size={18} /><span>Ort wählen</span></a></div>} />
      </div>
    );
  }

  if (!place || route.name === "ort") {
    return <Picker places={places} onChoose={choose} onRemove={removePlace} canClose={!!place} />;
  }

  const fc = load.state === "ok" ? load.fc : null;
  const day = fc ? fc.days[Math.min(sel, fc.days.length - 1)] : null;

  const topbar = (
    <div class="wrap topbar">
      <a class="brand" href="#heute" aria-label="Pilzwetter, zur Startseite">
        <Logo />
        <span>Pilzwetter</span>
      </a>
      <nav class="desk-nav" aria-label="Hauptnavigation">
        {NAV.map((n) => (
          <a href={"#" + n.name} aria-current={route.name === n.name || (n.name === "arten" && route.name === "art") ? "page" : undefined}>{n.label}</a>
        ))}
      </nav>
      <button class="place-btn" onClick={() => go("ort")} aria-label={`Ort: ${place.name}. Ort ändern`}>
        <Icon name="pin" size={18} />
        <span>{place.name}</span>
      </button>
    </div>
  );

  let view;
  if (route.name === "art") view = <SpeciesDetail id={route.id!} fc={fc} sel={sel} topbar={topbar} load={load} retry={retry} />;
  else if (route.name === "arten") view = <SpeciesList fc={fc} day={day} sel={sel} setSel={setSel} topbar={topbar} load={load} retry={retry} />;
  else if (route.name === "karte") view = <MapView place={place} sel={sel} setSel={setSel} fc={fc} topbar={topbar} />;
  else if (route.name === "wissen") view = <Knowledge topbar={topbar} />;
  else view = <Today place={place} load={load} fc={fc} day={day} sel={sel} setSel={setSel} topbar={topbar} retry={retry} />;

  return (
    <div class="app">
      {view}
      <nav class="tabbar" aria-label="Hauptnavigation">
        {NAV.map((n) => (
          <a href={"#" + n.name} aria-current={route.name === n.name || (n.name === "arten" && route.name === "art") ? "page" : undefined}>
            <Icon name={n.icon} />
            {n.label}
          </a>
        ))}
      </nav>
    </div>
  );
}

export function useNow() {
  return useMemo(() => new Date(), []);
}
