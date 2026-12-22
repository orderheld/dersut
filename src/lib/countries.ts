import type { Locale } from './i18n';

/** Lieferländer. Schweiz mit Post-Verzeichnis, Deutschland und Österreich seit 2026-12-22 (Entscheid Ferhat). */
export const COUNTRIES = ['CH', 'DE', 'AT'] as const;
export type Country = (typeof COUNTRIES)[number];

export const COUNTRY_NAMES: Record<Country, Record<Locale, string>> = {
  CH: { de: 'Schweiz', fr: 'Suisse', it: 'Svizzera', en: 'Switzerland' },
  DE: { de: 'Deutschland', fr: 'Allemagne', it: 'Germania', en: 'Germany' },
  AT: { de: 'Österreich', fr: 'Autriche', it: 'Austria', en: 'Austria' },
};

export function asCountry(v: unknown): Country {
  const s = String(v ?? '').toUpperCase();
  return (COUNTRIES as readonly string[]).includes(s) ? (s as Country) : 'CH';
}

/** Postleitzahl-Format je Land (Schweiz zusätzlich mit Post-Verzeichnis geprüft) */
export function zipOk(country: Country, zip: string): boolean {
  return country === 'DE' ? /^\d{5}$/.test(zip) : /^\d{4}$/.test(zip);
}

export const countryName = (c: string, lang: Locale) => COUNTRY_NAMES[asCountry(c)][lang];
