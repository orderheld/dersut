import type { Locale } from '@/lib/i18n';

/**
 * Saisonaler Hinweis (Weihnachten) in der Leiste ganz oben und im Startseiten-Header.
 * Erscheint nur zwischen `from` und `until` (Zeitzone Zürich) und verschwindet danach von selbst.
 * Für nächstes Jahr: Daten und `cutoff` anpassen.
 */
export const SEASON = {
  from: '2026-12-01',
  until: '2026-12-24',
  /** Letzter empfohlener Bestelltag für Lieferung vor Weihnachten (Online-Zahlung) */
  cutoff: '2026-12-18',
};

/** Ende des Bestelltags (Mitternacht Zürich, im Dezember MEZ = UTC+1) */
export const cutoffEnd = () => `${SEASON.cutoff}T23:59:59+01:00`;

type SeasonText = { long: (d: string) => string; short: (d: string) => string; kicker: string };

export const SEASON_TEXT: Record<Locale, SeasonText> = {
  de: {
    long: (d) => `Geschenkidee für Weihnachten: bis ${d} online bezahlen, rechtzeitig unter dem Baum`,
    short: (d) => `Weihnachtsgeschenk? Bis ${d} bestellen`,
    kicker: 'Das Geschenk für Kaffeeliebhaber',
  },
  fr: {
    long: (d) => `Idée cadeau pour Noël : payez en ligne d’ici le ${d}, livré à temps sous le sapin`,
    short: (d) => `Cadeau de Noël ? Commandez d’ici le ${d}`,
    kicker: 'Le cadeau des amateurs de café',
  },
  it: {
    long: (d) => `Idea regalo per Natale: pagate online entro il ${d}, arriva in tempo sotto l’albero`,
    short: (d) => `Regalo di Natale? Ordinate entro il ${d}`,
    kicker: 'Il regalo per chi ama il caffè',
  },
  en: {
    long: (d) => `Christmas gift idea: pay online by ${d} and it arrives in time for Christmas`,
    short: (d) => `Christmas gift? Order by ${d}`,
    kicker: 'The gift for coffee lovers',
  },
};

const DATE_LOCALE: Record<Locale, string> = { de: 'de-CH', fr: 'fr-CH', it: 'it-CH', en: 'en-GB' };

/** Aktiver saisonaler Hinweis oder null. Ohne Online-Zahlung kein «online bezahlen» im Text. */
export function seasonFor(lang: Locale, now = new Date(), online = true) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Zurich' }).format(now); // YYYY-MM-DD
  if (today < SEASON.from || today > SEASON.until) return null;
  const t = SEASON_TEXT[lang];
  const afterCutoff = today > SEASON.cutoff;
  const d = new Intl.DateTimeFormat(DATE_LOCALE[lang], { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(SEASON.cutoff + 'T12:00:00Z'));
  return {
    // Nach dem Stichtag kein Liefer-Versprechen mehr, nur noch die Geschenkidee
    long: afterCutoff ? t.kicker : online ? t.long(d) : t.short(d),
    short: afterCutoff ? t.kicker : t.short(d),
    kicker: t.kicker,
    /** Bestell-Stichtag als Satz, nach dem Stichtag leer */
    deadline: afterCutoff ? '' : GIFT_TEXT[lang].deadline(d),
  };
}

/** Geschenk-Texte für Startseite, Shop und Produktseiten. Nur echte Vorteile, keine Rabatte oder Streichpreise. */
type GiftText = { eyebrow: string; title: string; lead: string; perks: [string, string, string]; ribbon: string; cta: string; deadline: (d: string) => string; all: string; tip: string };

export const GIFT_TEXT: Record<Locale, GiftText> = {
  de: {
    eyebrow: 'Geschenkidee zu Weihnachten',
    title: 'Zweimal Gold zum Verschenken',
    lead: 'Preisgekrönter Espresso aus Conegliano: ein Geschenk, das jeden Morgen Freude macht.',
    perks: ['Gold Medal 2025', 'Original aus Italien', 'Gratisversand ab {free}'],
    ribbon: 'Geschenktipp',
    cta: 'Geschenkideen',
    deadline: (d) => `Bis ${d} bestellen, rechtzeitig unter dem Baum.`,
    all: 'Alle Sorten ansehen',
    tip: 'Geschenktipp zu Weihnachten',
  },
  fr: {
    eyebrow: 'Idée cadeau pour Noël',
    title: 'Deux fois l’or à offrir',
    lead: 'Un espresso primé de Conegliano : un cadeau qui fait plaisir chaque matin.',
    perks: ['Gold Medal 2025', 'Original d’Italie', 'Livraison offerte dès {free}'],
    ribbon: 'Idée cadeau',
    cta: 'Idées cadeaux',
    deadline: (d) => `Commandez d’ici le ${d}, livré à temps pour Noël.`,
    all: 'Voir tous les cafés',
    tip: 'Idée cadeau pour Noël',
  },
  it: {
    eyebrow: 'Idea regalo per Natale',
    title: 'Due volte oro da regalare',
    lead: 'Espresso premiato da Conegliano: un regalo che fa piacere ogni mattina.',
    perks: ['Gold Medal 2025', 'Originale dall’Italia', 'Spedizione gratuita da {free}'],
    ribbon: 'Idea regalo',
    cta: 'Idee regalo',
    deadline: (d) => `Ordinate entro il ${d}, arriva in tempo per Natale.`,
    all: 'Tutte le miscele',
    tip: 'Idea regalo per Natale',
  },
  en: {
    eyebrow: 'Christmas gift idea',
    title: 'Two golds to give',
    lead: 'Award-winning espresso from Conegliano: a gift that brings joy every morning.',
    perks: ['Gold Medal 2025', 'Original from Italy', 'Free shipping from {free}'],
    ribbon: 'Gift tip',
    cta: 'Gift ideas',
    deadline: (d) => `Order by ${d} to arrive in time for Christmas.`,
    all: 'See all blends',
    tip: 'Christmas gift tip',
  },
};
