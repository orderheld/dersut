import { chf } from '@/lib/format';
import type { Locale } from '@/lib/i18n';

/**
 * Preis pro Espresso: macht den Wert eines Kilos greifbar (Preisanker).
 * Grundlage: rund 7 g Bohnen pro Espresso (wie in den Ratgebern), also etwa 140 Tassen pro Kilogramm.
 */
const GRAMS_PER_CUP = 7;

function grams(weight: string): number | null {
  const m = /([\d.,]+)\s*(kg|g)\b/i.exec(weight);
  if (!m) return null;
  const n = parseFloat(m[1].replace(',', '.'));
  return m[2].toLowerCase() === 'kg' ? n * 1000 : n;
}

const TEXT: Record<Locale, { long: (cups: number, price: string) => string; short: (price: string) => string }> = {
  de: { long: (n, p) => `Ergibt rund ${n} Espressi: nur ca. ${p} pro Tasse`, short: (p) => `ca. ${p} pro Espresso` },
  fr: { long: (n, p) => `Environ ${n} espressos : seulement env. ${p} la tasse`, short: (p) => `env. ${p} l’espresso` },
  it: { long: (n, p) => `Circa ${n} espressi: solo ca. ${p} a tazzina`, short: (p) => `ca. ${p} a espresso` },
  en: { long: (n, p) => `Makes around ${n} espressos: only approx. ${p} per cup`, short: (p) => `approx. ${p} per espresso` },
};

/** null, wenn das Gewicht nicht erkennbar ist (z. B. Zubehör) */
export function perCup(price: number, weight: string, lang: Locale): { long: string; short: string } | null {
  const g = grams(weight);
  if (!g || g < 100 || !price) return null;
  const cups = g / GRAMS_PER_CUP;
  const each = chf(Math.round(price / cups));
  return { long: TEXT[lang].long(Math.floor(cups / 10) * 10, each), short: TEXT[lang].short(each) };
}
