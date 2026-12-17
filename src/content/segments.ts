import type { Locale } from '@/lib/i18n';

/**
 * Branchen-Kacheln für Geschäftskunden auf der Startseite. Jede führt direkt zur passenden Anfrage
 * (Branche im Formular vorgewählt). Nur Aussagen, die auf den Gastronomie- und Firmenseiten belegt sind.
 */
export type Segment = { icon: 'cup' | 'users' | 'shield' | 'bag'; path: string; typ: string; title: string; text: string };

const PATHS = [
  ['cup', '/gastronomie', 'Restaurant'],
  ['users', '/firmen', 'Büro / Firma'],
  ['shield', '/firmen', 'Praxis / Kanzlei'],
  ['bag', '/firmen', 'Detailhandel'],
] as const;

const TEXT: Record<Locale, { eyebrow: string; title: string; lead: string; cta: string; items: [string, string][] }> = {
  de: {
    eyebrow: 'Für Geschäftskunden',
    title: 'Dersut für Ihr Unternehmen',
    lead: 'Ob Bar, Büro, Praxis oder Laden: Wir liefern Original Dersut Caffè in die ganze Schweiz, mit Mengenpreisen und persönlicher Beratung. Antwort innert 24 Stunden.',
    cta: 'Angebot anfragen',
    items: [
      ['Gastronomie & Hotellerie', 'Italienischer Espresso für Restaurant, Bar, Café und Hotel.'],
      ['Büro & Firmen', 'Frische Bohnen für den Vollautomaten, Lieferung nach Plan.'],
      ['Praxis & Kanzlei', 'Ein Espresso, der Patienten, Klienten und Team willkommen heisst.'],
      ['Detailhandel', 'Original Dersut Caffè für Ihr Sortiment: Feinkost, Bäckerei, Laden.'],
    ],
  },
  fr: {
    eyebrow: 'Pour les professionnels',
    title: 'Dersut pour votre entreprise',
    lead: 'Bar, bureau, cabinet ou magasin : nous livrons l’original Dersut Caffè dans toute la Suisse, avec prix de quantité et conseil personnel. Réponse sous 24 heures.',
    cta: 'Demander une offre',
    items: [
      ['Restauration & hôtellerie', 'Un espresso italien pour restaurant, bar, café et hôtel.'],
      ['Bureaux & entreprises', 'Des grains frais pour la machine automatique, livrés selon plan.'],
      ['Cabinets & études', 'Un espresso pour accueillir patients, clients et équipe.'],
      ['Commerce de détail', 'L’original Dersut Caffè dans votre assortiment : épicerie fine, boulangerie, magasin.'],
    ],
  },
  it: {
    eyebrow: 'Per i clienti aziendali',
    title: 'Dersut per la vostra azienda',
    lead: 'Bar, ufficio, studio o negozio: consegniamo l’originale Dersut Caffè in tutta la Svizzera, con prezzi per quantità e consulenza personale. Risposta entro 24 ore.',
    cta: 'Richiedere un’offerta',
    items: [
      ['Gastronomia & hotel', 'Espresso italiano per ristorante, bar, caffè e hotel.'],
      ['Uffici & aziende', 'Chicchi freschi per la macchina automatica, consegne programmate.'],
      ['Studi medici & legali', 'Un espresso per accogliere pazienti, clienti e team.'],
      ['Commercio al dettaglio', 'L’originale Dersut Caffè nel vostro assortimento: gastronomia, panetteria, negozio.'],
    ],
  },
  en: {
    eyebrow: 'For business customers',
    title: 'Dersut for your business',
    lead: 'Bar, office, practice or shop: we deliver original Dersut Caffè throughout Switzerland, with volume pricing and personal advice. Reply within 24 hours.',
    cta: 'Request an offer',
    items: [
      ['Hospitality & hotels', 'Italian espresso for restaurants, bars, cafés and hotels.'],
      ['Offices & companies', 'Fresh beans for the bean-to-cup machine, delivered on schedule.'],
      ['Practices & law firms', 'An espresso that welcomes patients, clients and your team.'],
      ['Retail', 'Original Dersut Caffè for your range: delis, bakeries, shops.'],
    ],
  },
};

export function segments(lang: Locale) {
  const t = TEXT[lang];
  return {
    ...t,
    items: t.items.map(([title, text], i): Segment => ({ icon: PATHS[i][0], path: PATHS[i][1], typ: PATHS[i][2], title, text })),
  };
}
