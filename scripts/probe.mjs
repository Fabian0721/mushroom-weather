import { execSync } from "node:child_process";
const run = (c) => { try { return execSync(c, { encoding: "utf8", timeout: 150000 }).slice(0, 600); } catch (e) { return "FEHLER " + String(e.message).slice(0, 300); } };
const g = encodeURIComponent(JSON.stringify({ points: [[8.69, 49.41], [8.75, 49.40], [8.80, 49.45], [8.60, 49.35]], spatialReference: { wkid: 4326 } }));
for (const h of ["copernicus.discomap.eea.europa.eu", "image.discomap.eea.europa.eu"]) {
  console.log("PROBE", h, run(`curl -4 -sS -m 60 -w ' [%{http_code} %{time_total}s]' "https://${h}/arcgis/rest/services/GioLandPublic/HRL_ForestType_2018/ImageServer/getSamples?geometry=${g}&geometryType=esriGeometryMultipoint&returnFirstValueOnly=true&f=json"`));
}
console.log("PROBE wms", run(`curl -4 -sS -m 60 -o /dev/null -w '[%{http_code} %{time_total}s %{size_download}]' "https://image.discomap.eea.europa.eu/arcgis/services/GioLandPublic/HRL_ForestType_2018/ImageServer/WMSServer?service=WMS&request=GetCapabilities"`));
console.log("PROBE bkg", run(`curl -4 -sS -m 60 -o /dev/null -w '[%{http_code} %{time_total}s %{size_download}]' "https://sgx.geodatenzentrum.de/wms_clc5_2018?service=WMS&request=GetCapabilities"`));
console.log("PROBE overpass", run(`curl -4 -sS -m 90 -w ' [%{http_code} %{time_total}s]' "https://overpass-api.de/api/interpreter" --data-urlencode 'data=[out:json][timeout:60];(way["landuse"="forest"](49.38,8.68,49.42,8.74););out tags 3;' | head -c 500`));
