import type { Locale } from '@/lib/i18n';

/** Kasse: Land (Schweiz, Deutschland, Österreich) und Abgleich von PLZ und Ort mit dem Verzeichnis der Schweizerischen Post */
export const PLACE: Record<Locale, {
  country: string; countryValue: string; onlyCh: string; choose: string;
  unknownZip: string; badZip: string; abroad: (ship: string) => string; wrongCity: (zip: string, places: string[]) => string;
}> = {
  de: {
    country: 'Land',
    countryValue: 'Schweiz',
    onlyCh: 'Wir liefern in die Schweiz, nach Deutschland und Österreich.',
    choose: 'Bitte Ort wählen',
    unknownZip: 'Diese PLZ gibt es in der Schweiz nicht. Bitte prüfen.',
    badZip: 'Bitte eine gültige Postleitzahl eingeben (Deutschland 5, Österreich 4 Ziffern).',
    abroad: (ship) => `Versand nach Deutschland und Österreich: ${ship}. Bei der Einfuhr können Zoll, Einfuhrumsatzsteuer und in Deutschland Kaffeesteuer anfallen; diese bezahlt der Empfänger.`,
    wrongCity: (zip, p) => `Der Ort passt nicht zur PLZ ${zip}. Laut Post gehört dazu: ${p.join(', ')}.`,
  },
  fr: {
    country: 'Pays',
    countryValue: 'Suisse',
    onlyCh: 'Nous livrons en Suisse, en Allemagne et en Autriche.',
    choose: 'Choisir la localité',
    unknownZip: 'Ce NPA n’existe pas en Suisse. Veuillez vérifier.',
    badZip: 'Veuillez saisir un code postal valide (Allemagne 5, Autriche 4 chiffres).',
    abroad: (ship) => `Livraison en Allemagne et en Autriche : ${ship}. À l’importation, des droits de douane, la TVA à l’importation et, en Allemagne, la taxe sur le café peuvent s’appliquer ; ils sont à la charge du destinataire.`,
    wrongCity: (zip, p) => `La localité ne correspond pas au NPA ${zip}. Selon la Poste : ${p.join(', ')}.`,
  },
  it: {
    country: 'Paese',
    countryValue: 'Svizzera',
    onlyCh: 'Consegniamo in Svizzera, Germania e Austria.',
    choose: 'Scegliere la località',
    unknownZip: 'Questo NPA non esiste in Svizzera. Verificate.',
    badZip: 'Inserite un codice postale valido (Germania 5, Austria 4 cifre).',
    abroad: (ship) => `Spedizione in Germania e Austria: ${ship}. All’importazione possono essere dovuti dazi, IVA all’importazione e, in Germania, l’imposta sul caffè, a carico del destinatario.`,
    wrongCity: (zip, p) => `La località non corrisponde al NPA ${zip}. Secondo la Posta: ${p.join(', ')}.`,
  },
  en: {
    country: 'Country',
    countryValue: 'Switzerland',
    onlyCh: 'We deliver to Switzerland, Germany and Austria.',
    choose: 'Please choose the town',
    unknownZip: 'This postcode does not exist in Switzerland. Please check.',
    badZip: 'Please enter a valid postcode (Germany 5, Austria 4 digits).',
    abroad: (ship) => `Shipping to Germany and Austria: ${ship}. On import, customs duty, import VAT and, in Germany, coffee tax may apply; these are paid by the recipient.`,
    wrongCity: (zip, p) => `The town does not match postcode ${zip}. According to Swiss Post: ${p.join(', ')}.`,
  },
};
