import { useEffect, useRef, useState } from "preact/hooks";
import { reversePlace, searchPlaces, type Place } from "../api/openmeteo";
import { Icon, Logo } from "../ui/glyph";
import { go } from "../app";

const QUICK: Place[] = [
  { name: "Heidelberg", region: "Baden-Württemberg", lat: 49.4077, lon: 8.6908 },
  { name: "München", region: "Bayern", lat: 48.1374, lon: 11.5755 },
  { name: "Berlin", region: "Berlin", lat: 52.5244, lon: 13.4105 },
  { name: "Hamburg", region: "Hamburg", lat: 53.5507, lon: 9.993 },
  { name: "Köln", region: "Nordrhein-Westfalen", lat: 50.9333, lon: 6.95 },
  { name: "Freiburg", region: "Baden-Württemberg", lat: 47.9959, lon: 7.8522 },
];

export function Picker({ places, onChoose, onRemove, canClose }: { places: Place[]; onChoose: (p: Place) => void; onRemove: (p: Place) => void; canClose: boolean }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Place[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { input.current?.focus(); }, []);

  useEffect(() => {
    if (q.trim().length < 2) { setRes(null); return; }
    const ctl = new AbortController();
    const t = setTimeout(() => {
      setBusy(true);
      searchPlaces(q.trim(), ctl.signal)
        .then((r) => { setRes(r); setMsg(""); })
        .catch((e) => { if (e.name !== "AbortError") setMsg("Die Ortssuche ist gerade nicht erreichbar. Prüfe deine Verbindung."); })
        .finally(() => setBusy(false));
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);

  const locate = () => {
    if (!("geolocation" in navigator)) { setMsg("Dein Browser kann den Standort nicht bestimmen. Suche deinen Ort einfach mit Namen."); return; }
    setBusy(true);
    setMsg("Standort wird bestimmt …");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const p = await reversePlace(pos.coords.latitude, pos.coords.longitude);
        setBusy(false);
        setMsg("");
        onChoose(p);
      },
      (err) => {
        setBusy(false);
        setMsg(err.code === 1 ? "Standortfreigabe abgelehnt. Du kannst deinen Ort auch mit Namen suchen." : "Der Standort konnte nicht bestimmt werden. Suche deinen Ort mit Namen.");
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60e3 },
    );
  };

  return (
    <div class="onb">
      <header class="band">
        <div class="wrap topbar">
          <a class="brand" href="#heute"><Logo /><span>Pilzwetter</span></a>
          {canClose && (
            <button class="place-btn" onClick={() => go("heute")} aria-label="Schließen">
              <Icon name="x" size={18} /><span>Schließen</span>
            </button>
          )}
        </div>
        <div class="wrap verdict">
          <h1>{canClose ? "Ort wählen" : "Wann lohnt sich die Pilzsuche?"}</h1>
          <p class="lead">
            {canClose
              ? "Für welchen Ort möchtest du das Pilzwetter sehen?"
              : "Pilzwetter verbindet Regen, Temperatur und echte Funddaten zu einer Prognose für die nächsten 14 Tage, für 22 bekannte Speisepilze."}
          </p>
        </div>
      </header>
      <main class="content wrap picker">
        <button class="btn primary" onClick={locate} disabled={busy} style={{ width: "100%" }}>
          <Icon name="locate" size={20} /> Meinen Standort verwenden
        </button>
        <form class="search" role="search" onSubmit={(e) => { e.preventDefault(); if (res?.[0]) onChoose(res[0]); }}>
          <label class="sr" for="q">Ort suchen</label>
          <input id="q" ref={input} type="search" placeholder="Ort oder Postleitzahl suchen" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} autocomplete="off" enterkeyhint="search" />
        </form>
        {msg && <p class="small" role="status">{msg}</p>}
        {res && (
          <ul class="results" aria-label="Suchergebnisse">
            {res.length === 0 && !busy && <li class="muted small" style={{ padding: "12px 6px" }}>Kein Ort gefunden. Versuch es mit einem anderen Namen.</li>}
            {res.map((p) => (
              <li>
                <button onClick={() => onChoose(p)}>
                  <span><b>{p.name}</b><br /><span class="small muted">{p.region}</span></span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {!res && places.length > 0 && (
          <section style={{ marginTop: "18px" }}>
            <h2 style={{ fontSize: "20px", marginBottom: "6px" }}>Deine Orte</h2>
            <ul class="results">
              {places.map((p) => (
                <li style={{ display: "grid", gridTemplateColumns: "1fr auto", alignItems: "center" }}>
                  <button onClick={() => onChoose(p)}>
                    <span><b>{p.name}</b><br /><span class="small muted">{p.region}</span></span>
                  </button>
                  <button class="rm" style={{ borderBottom: "1px solid var(--line)", height: "100%", width: "52px" }} onClick={() => onRemove(p)} aria-label={`${p.name} entfernen`}>
                    <Icon name="x" size={18} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {!res && (
          <section style={{ marginTop: "20px" }}>
            <h2 style={{ fontSize: "20px", marginBottom: "6px" }}>Beliebte Orte</h2>
            <div class="quick">{QUICK.map((p) => <button onClick={() => onChoose(p)}>{p.name}</button>)}</div>
          </section>
        )}
        <p class="small muted" style={{ marginTop: "28px" }}>
          Dein Standort wird nur genutzt, um das Wetter abzurufen, und bleibt auf deinem Gerät. Mehr dazu unter <a href="#wissen-daten">Datenschutz</a>.
        </p>
      </main>
    </div>
  );
}
