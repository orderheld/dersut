import { config, type QtyTier } from './config';

/** Stufen aufsteigend nach Mindestmenge, nur gültige Werte. */
export function qtyTiers(): QtyTier[] {
  return [...config.shop.qtyTiers].filter((t) => t.min >= 2 && t.pct > 0 && t.pct <= 50).sort((a, b) => a.min - b.min);
}

/** Rabatt in Prozent für diese Anzahl Packungen (0 = keiner). */
export function qtyPct(units: number): number {
  let pct = 0;
  for (const t of qtyTiers()) if (units >= t.min) pct = t.pct;
  return pct;
}

/** Nächste Stufe, die noch nicht erreicht ist. */
export function nextQtyTier(units: number): QtyTier | null {
  return qtyTiers().find((t) => units < t.min && t.pct > qtyPct(units)) ?? null;
}

/** Rabatt in Rappen, auf 5 Rappen gerundet. */
export function qtyDiscount(subtotal: number, pct: number): number {
  if (!pct) return 0;
  return Math.round((subtotal * pct) / 100 / 5) * 5;
}

/** «3:5, 6:10» ⇄ Stufen (für das Admin-Formular). */
export function formatTiers(t: QtyTier[]): string {
  return t.map((x) => `${x.min}:${x.pct}`).join(', ');
}
export function parseTiers(s: string): QtyTier[] | null {
  const out: QtyTier[] = [];
  for (const part of s.split(/[,;]/).map((x) => x.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)\s*[:=x×]\s*(\d+(?:[.,]\d+)?)\s*%?$/);
    if (!m) return null;
    const min = Number(m[1]);
    const pct = Number(m[2].replace(',', '.'));
    if (!(min >= 2 && min <= 50 && pct > 0 && pct <= 50)) return null;
    out.push({ min, pct });
  }
  return out.sort((a, b) => a.min - b.min);
}
