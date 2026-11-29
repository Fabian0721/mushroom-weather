// Testet, ob der Copernicus-Walddienst erreichbar ist
const base = "https://copernicus.discomap.eea.europa.eu/arcgis/rest/services/GioLandPublic/HRL_ForestType_2018/ImageServer";
const alt = "https://image.discomap.eea.europa.eu/arcgis/rest/services/GioLandPublic/HRL_ForestType_2018/ImageServer";
async function sample(b, n) {
  const points = [];
  for (let i = 0; i < n; i++) points.push([8.5 + (i % 25) * 0.02, 49.2 + Math.floor(i / 25) * 0.02]);
  const body = new URLSearchParams({ geometry: JSON.stringify({ points, spatialReference: { wkid: 4326 } }), geometryType: "esriGeometryMultipoint", returnFirstValueOnly: "true", f: "json" });
  const t = Date.now();
  const r = await fetch(b + "/getSamples", { method: "POST", body, signal: AbortSignal.timeout(120000) });
  const txt = await r.text();
  console.log(b.slice(8, 30), n, r.status, Date.now() - t, "ms", txt.length, txt.slice(0, 400));
  try { const j = JSON.parse(txt); const c = {}; for (const s of j.samples || []) c[s.value] = (c[s.value] || 0) + 1; console.log("Werte", JSON.stringify(c)); } catch {}
}
for (const b of [base, alt]) for (const n of [10, 500, 2000]) { try { await sample(b, n); } catch (e) { console.log("FEHLER", b.slice(8, 30), n, String(e), e.cause?.code); } }
