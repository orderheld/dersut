import type { Locale } from '@/lib/i18n';

/** Kasse: Land (nur Schweiz) und Abgleich von PLZ und Ort mit dem Verzeichnis der Schweizerischen Post */
export const PLACE: Record<Locale, {
  country: string; countryValue: string; onlyCh: string; choose: string;
  unknownZip: string; wrongCity: (zip: string, places: string[]) => string;
}> = {
  de: {
    country: 'Land',
    countryValue: 'Schweiz',
    onlyCh: 'Wir liefern nur innerhalb der Schweiz.',
    choose: 'Bitte Ort wählen',
    unknownZip: 'Diese PLZ gibt es in der Schweiz nicht. Bitte prüfen (wir liefern nur innerhalb der Schweiz).',
    wrongCity: (zip, p) => `Der Ort passt nicht zur PLZ ${zip}. Laut Post gehört dazu: ${p.join(', ')}.`,
  },
  fr: {
    country: 'Pays',
    countryValue: 'Suisse',
    onlyCh: 'Nous livrons uniquement en Suisse.',
    choose: 'Choisir la localité',
    unknownZip: 'Ce NPA n’existe pas en Suisse. Veuillez vérifier (nous livrons uniquement en Suisse).',
    wrongCity: (zip, p) => `La localité ne correspond pas au NPA ${zip}. Selon la Poste : ${p.join(', ')}.`,
  },
  it: {
    country: 'Paese',
    countryValue: 'Svizzera',
    onlyCh: 'Consegniamo solo in Svizzera.',
    choose: 'Scegliere la località',
    unknownZip: 'Questo NPA non esiste in Svizzera. Verificate (consegniamo solo in Svizzera).',
    wrongCity: (zip, p) => `La località non corrisponde al NPA ${zip}. Secondo la Posta: ${p.join(', ')}.`,
  },
  en: {
    country: 'Country',
    countryValue: 'Switzerland',
    onlyCh: 'We deliver within Switzerland only.',
    choose: 'Please choose the town',
    unknownZip: 'This postcode does not exist in Switzerland. Please check (we deliver within Switzerland only).',
    wrongCity: (zip, p) => `The town does not match postcode ${zip}. According to Swiss Post: ${p.join(', ')}.`,
  },
};
