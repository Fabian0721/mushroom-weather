import { execSync } from "node:child_process";
const run = (c) => { try { return execSync(c, { encoding: "utf8", timeout: 100000 }).slice(0, 700); } catch (e) { return "FEHLER " + String(e.message).slice(-300); } };
const urls = [
  "https://s3-eu-west-1.amazonaws.com/vito.landcover.global/v3.0.1/2019/E000N60/E000N60_PROBAV_LC100_global_v3.0.1_2019-nrt_Discrete-Classification-map_EPSG-4326.tif",
  "https://s3-eu-west-1.amazonaws.com/vito.landcover.global/v3.0.1/2019/E000N60/E000N60_PROBAV_LC100_global_v3.0.1_2019-nrt_Forest-Type-layer_EPSG-4326.tif",
  "https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N48E009_Map.tif",
  "https://zenodo.org/api/records/3939050",
];
for (const u of urls) console.log("PROBE", u.slice(8, 60), run(`curl -sS -m 40 -r 0-1023 -o /tmp/x -D - "${u}" | grep -iE "^HTTP|content-range|content-length|content-type" | tr '\\n' ' '`));
