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
  };
}
