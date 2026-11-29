import { useState } from "preact/hooks";

export function ShareButton() {
  const [done, setDone] = useState("");
  const share = async () => {
    const url = location.href.split("#")[0];
    const data = { title: "Pilzwetter", text: "Wann lohnt sich die Pilzsuche? Pilz-Index für die nächsten 14 Tage.", url };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(url);
      setDone("Link kopiert");
    } catch (e) {
      if ((e as Error).name !== "AbortError") setDone(url);
    }
  };
  return (
    <p style={{ margin: "0 0 12px" }}>
      <button class="btn" onClick={share}>Pilzwetter teilen</button>
      {done && <span class="small muted" role="status" style={{ marginLeft: "10px" }}>{done}</span>}
    </p>
  );
}

export function Attribution() {
  return (
    <footer class="foot">
      <ShareButton />
      <p>
        Wetterdaten: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0), Funddaten:{" "}
        <a href="https://www.gbif.org/" target="_blank" rel="noopener">GBIF.org</a>. Der Pilz-Index ist eine Schätzung, keine Garantie für Funde.
      </p>
      <p class="links">
        <a href="#wissen-index">So funktioniert der Index</a>
        <a href="#wissen-daten">Datenschutz und Quellen</a>
        <a href="https://www.wildschytz.com/policies/legal-notice" target="_blank" rel="noopener">Impressum</a>
      </p>
    </footer>
  );
}

export function Wildschytz() {
  return (
    <a class="cta" href="https://www.wildschytz.com/" target="_blank" rel="noopener">
      <strong>Mit Profis in den Pilzwald</strong>
      <span>Auf geführten Pilzwanderungen von Wildschytz lernst du Speisepilze und ihre giftigen Doppelgänger sicher zu unterscheiden.</span>
      <span style={{ color: "var(--gold)", fontWeight: 700 }}>Wanderung finden</span>
    </a>
  );
}
