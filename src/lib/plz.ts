import PLZ from '@/data/plz.json';

/**
 * Schweizer Postleitzahlen mit ihren Ortschaften (amtliches Ortschaftenverzeichnis, PLZ der Schweizerischen Post).
 * Nur Schweiz, ohne Liechtenstein. Aktualisieren: scripts/plz-update.mjs
 */
const DATA = PLZ as Record<string, string[]>;

export const placesFor = (zip: string): string[] => DATA[zip.trim()] ?? [];

/** Für den Vergleich: Gross/klein, Akzente, Satzzeichen und «St.»/«Sankt» spielen keine Rolle */
const norm = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\bsankt\b|\bsaint\b|\bsainte\b|\bste\b/g, 'st')
    .replace(/[^a-z0-9]/g, '');
/** «Aesch BL» darf auch als «Aesch» eingegeben werden */
const base = (s: string) => s.replace(/\s+[A-Z]{2}$/, '');

/**
 * Passt der Ort zur PLZ? Gibt die amtliche Schreibweise zurück (z. B. «aesch» -> «Aesch BL»),
 * oder null, wenn die PLZ unbekannt ist oder der Ort nicht dazugehört.
 */
export function matchPlace(zip: string, city: string): string | null {
  const c = norm(city);
  if (!c) return null;
  const list = placesFor(zip);
  return list.find((p) => norm(p) === c) ?? list.find((p) => norm(base(p)) === c) ?? null;
}
