// Aktualisiert src/data/plz.json (PLZ -> Ortschaften) aus dem amtlichen Ortschaftenverzeichnis
// (swisstopo, PLZ der Schweizerischen Post). Nur Schweiz: Liechtenstein (ohne Kanton) wird weggelassen.
//
//   1. https://data.geo.admin.ch/ch.swisstopo-vd.ortschaftenverzeichnis_plz/ortschaftenverzeichnis_plz/ortschaftenverzeichnis_plz_4326.csv.zip
//      herunterladen und entpacken
//   2. node scripts/plz-update.mjs pfad/zu/AMTOVZ_CSV_WGS84.csv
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
const out = {};
for (const zip of Object.keys(places).sort()) out[zip] = places[zip];
writeFileSync(new URL('../src/data/plz.json', import.meta.url), JSON.stringify(out));
console.log(`${Object.keys(out).length} PLZ geschrieben`);
