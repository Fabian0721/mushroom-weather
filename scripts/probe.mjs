import { execSync } from "node:child_process";
const run = (c, n = 1500) => { try { return execSync(c, { encoding: "utf8", timeout: 100000 }).slice(0, n); } catch (e) { return "FEHLER " + String(e.message).slice(-300); } };
console.log("PROBE s3list", run(`curl -sS -m 40 "https://s3-eu-west-1.amazonaws.com/vito.landcover.global/?list-type=2&prefix=v3.0.1/2019/E000N60/&max-keys=30" | tr '<' '\\n' | grep -E "^Key>|^Size>|^Code>|^Message>" | tr '\\n' ' '`));
console.log("PROBE zen", run(`curl -sS -m 40 "https://zenodo.org/api/records/3939050" | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const j=JSON.parse(s);console.log(j.files.map(f=>f.key+' '+f.size+' '+(f.links&&f.links.self)).join(' | '))})"`, 3000));
