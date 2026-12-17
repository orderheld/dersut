// Aktualisiert src/data/plz.json (PLZ -> Ortschaften) aus dem amtlichen Ortschaftenverzeichnis
// (swisstopo, PLZ der Schweizerischen Post). Nur Schweiz: Liechtenstein (ohne Kanton) wird weggelassen.
//
//   1. https://data.geo.admin.ch/ch.swisstopo-vd.ortschaftenverzeichnis_plz/ortschaftenverzeichnis_plz/ortschaftenverzeichnis_plz_4326.csv.zip
//      herunterladen und entpacken
//   2. Postfach-, Firmen- und Sonder-PLZ der Post (z. B. 3002 Bern, 8021 Zürich) fehlen dort. Sie kommen aus
//      GeoNames (Quelle Post): https://download.geonames.org/export/zip/CH.zip herunterladen und entpacken
//   3. node scripts/plz-update.mjs pfad/zu/AMTOVZ_CSV_WGS84.csv pfad/zu/CH.txt
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) throw new Error('Pfad zur AMTOVZ-CSV angeben');
const lines = readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
const head = lines.shift().split(';');
const col = (n) => { const i = head.indexOf(n); if (i < 0) throw new Error(`Spalte ${n} fehlt`); return i; };
const [cName, cZip, cCanton] = [col('Ortschaftsname'), col('PLZ4'), col('Kantonskürzel')];

const places = {}; // zip -> Ortschaften (Reihenfolge wie im Verzeichnis, Hauptort zuerst)
for (const l of lines) {
  const f = l.split(';');
  if (!f[cCanton]) continue; // Liechtenstein
  const zip = f[cZip];
  const name = f[cName].replace(/\s+\d+$/, '').trim(); // «Lausanne 25» -> «Lausanne»
  if (!/^\d{4}$/.test(zip) || !name) continue;
  const list = (places[zip] ??= []);
  if (!list.includes(name)) list.push(name);
}
// Sonder-PLZ ergänzen. Namen wie «Bern PostFinance», «Genève 71 CS CP» oder «Aarau 1» auf den Ort kürzen.
const gnFile = process.argv[3];
if (gnFile) {
  const known = new Set(Object.values(places).flat());
  const ortOf = (raw) => {
    const words = raw.replace(/\s+\d+(\s.*)?$/, '').split(/\s+/);
    for (let n = words.length; n > 0; n--) { const c = words.slice(0, n).join(' '); if (known.has(c)) return c; }
    return words[0];
  };
  const extra = {};
  for (const l of readFileSync(gnFile, 'utf8').split(/\r?\n/)) {
    const f = l.split('\t');
    if (f[0] !== 'CH' || !/^\d{4}$/.test(f[1]) || !f[4] || places[f[1]]) continue;
    const list = (extra[f[1]] ??= []);
    const name = ortOf(f[2].trim());
    if (name && !list.includes(name)) list.push(name);
  }
  Object.assign(places, extra);
  console.log(`${Object.keys(extra).length} Postfach-/Sonder-PLZ ergänzt`);
}
const out = {};
for (const zip of Object.keys(places).sort()) out[zip] = places[zip];
const json = JSON.stringify(out);
writeFileSync(new URL('../src/data/plz.json', import.meta.url), json);
// Version für die URL /plz.json?v=…: Browser laden nach jeder Aktualisierung sicher die neue Liste
const version = createHash('sha1').update(json).digest('hex').slice(0, 10);
writeFileSync(new URL('../src/data/plz-version.ts', import.meta.url), `export const PLZ_VERSION = '${version}';\n`);
console.log(`${Object.keys(out).length} PLZ geschrieben`);
