import type { Locale } from '@/lib/i18n';

/** Abweichende Lieferadresse in der Kasse (z. B. Kaffee als Geschenk direkt an jemand anderen senden) */
export const DELIVERY: Record<Locale, { toggle: string; hint: string; title: string; name: string; company: string; shipTo: string; billing: string }> = {
  de: {
    toggle: 'An eine andere Adresse liefern, z. B. als Geschenk',
    hint: 'Die Rechnung geht an Sie, das Paket direkt an die Person, die Sie beschenken.',
    title: 'Lieferadresse',
    name: 'Vor- und Nachname',
    company: 'Firma',
    shipTo: 'Lieferung an',
    billing: 'Rechnungsadresse',
  },
  fr: {
    toggle: 'Livrer à une autre adresse, p. ex. comme cadeau',
    hint: 'La facture vous est adressée, le colis part directement chez la personne à qui vous l’offrez.',
    title: 'Adresse de livraison',
    name: 'Prénom et nom',
    company: 'Entreprise',
    shipTo: 'Livraison à',
    billing: 'Adresse de facturation',
  },
  it: {
    toggle: 'Consegnare a un altro indirizzo, ad es. come regalo',
    hint: 'La fattura è intestata a voi, il pacco va direttamente alla persona a cui lo regalate.',
    title: 'Indirizzo di consegna',
    name: 'Nome e cognome',
    company: 'Azienda',
    shipTo: 'Consegna a',
    billing: 'Indirizzo di fatturazione',
  },
  en: {
    toggle: 'Deliver to a different address, e.g. as a gift',
    hint: 'The invoice goes to you, the parcel goes straight to the person you are giving it to.',
    title: 'Delivery address',
    name: 'Full name',
    company: 'Company',
    shipTo: 'Deliver to',
    billing: 'Billing address',
  },
};
