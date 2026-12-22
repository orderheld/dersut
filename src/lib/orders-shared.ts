import { config } from './config';

type OrderLike = { number: string; created_at: Date | string };

/** Zahlungszweck: nur die Bestellnummer, damit er in allen Sprachen gleich ist und im Bankauszug eindeutig zugeordnet werden kann. */
export function paymentMessage(o: { number: string }): string {
  return o.number;
}

export function dueDate(o: OrderLike): Date {
  const d = new Date(o.created_at);
  d.setDate(d.getDate() + config.shop.paymentDays);
  return d;
}

/** Abweichende Lieferadresse, z. B. wenn Kaffee als Geschenk direkt an jemand anderen geht */
export type ShipTo = { name: string; company: string; street: string; zip: string; city: string; country?: string };

type AddrOrder = { company: string; salutation?: string; first_name: string; last_name: string; street: string; zip: string; city: string; ship_to: ShipTo | null; country?: string };

/** Landeszeile nur ausserhalb der Schweiz (Post-Etikett: Land in Grossbuchstaben) */
const COUNTRY_LINE: Record<string, string> = { DE: 'DEUTSCHLAND', AT: 'ÖSTERREICH' };
const countryLine = (c?: string) => COUNTRY_LINE[String(c ?? '').toUpperCase()] ?? '';

/** Rechnungsadresse als Zeilen (Firma, Name, Strasse, PLZ Ort) */
export function billingLines(o: AddrOrder, withSalutation = false): string[] {
  const name = `${withSalutation ? (o.salutation ?? '') + ' ' : ''}${o.first_name} ${o.last_name}`.replace(/\s+/g, ' ').trim();
  return [o.company, name, o.street, `${o.zip} ${o.city}`, countryLine(o.country)].filter(Boolean);
}

/** Adresse, an die das Paket geht: abweichende Lieferadresse oder sonst die Rechnungsadresse */
export function deliveryLines(o: AddrOrder, withSalutation = false): string[] {
  const s = o.ship_to;
  return s ? [s.company, s.name, s.street, `${s.zip} ${s.city}`, countryLine(s.country)].filter(Boolean) : billingLines(o, withSalutation);
}

/** Rabatt einer gespeicherten Bestellung in ganzen Prozent des Warenwerts (für die Bezeichnung «Mengenrabatt 5 %») */
export function discountPct(o: { discount: number; subtotal: number }): number {
  return o.subtotal > 0 ? Math.round((o.discount * 100) / o.subtotal) : 0;
}
