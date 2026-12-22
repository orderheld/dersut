/**
 * Zentrale Konfiguration von Dersut Kaffee Schweiz.
 * Felder mit TODO vor dem Livegang ausfüllen.
 */
export const config = {
  siteName: 'Dersut Kaffee Schweiz',
  siteUrl: process.env.SITE_URL || 'https://dersut.ch',
  primaryHost: 'dersut.ch',

  company: {
    name: 'Dersut Kaffee GmbH',
    // Geschäftsadresse laut Ferhat (2026-11-01). Sitz im Handelsregister (Zefix) noch Basel.
    street: 'Hauptstrasse 73',
    zip: '4147',
    city: 'Aesch (BL)',
    phone: '+41 78 673 21 47', // im Admin änderbar (Firma & Shop)
    uid: 'CHE-452.988.706',
    vatNo: 'CHE-452.988.706 MWST',
    register: 'Handelsregisteramt des Kantons Basel-Stadt',
  },

  // Eine Adresse für alles: Absender der Shop-E-Mails, Bestellkopien, Kontaktformular
  email: {
    orders: 'info@dersut.ch',
    contact: 'info@dersut.ch',
    info: 'info@dersut.ch',
    from: process.env.MAIL_FROM || 'Dersut Kaffee Schweiz <info@dersut.ch>',
  },

  bank: {
    holder: 'Dersut Kaffee GmbH',
    bank: 'Basler Kantonalbank',
    iban: 'CH3200770255047082001',
  },

  shop: {
    shipping: 900, // Rappen, Postversand Schweiz pauschal (im Admin unter Firma & Shop änderbar)
    shippingAbroad: 1900, // Rappen, Deutschland und Österreich pauschal, ohne Gratisversand (Entscheid Ferhat 2026-12-22)
    freeShippingFrom: 10000, // Rappen: ab diesem Warenwert ist der Versand gratis (im Admin änderbar)
    vatRate: 8.1, // Prozent, in den Preisen enthalten
    orderPrefix: 'DS',
    paymentDays: 10,
    maxQty: 50,
    /** Mengenrabatt: ab `min` Packungen im Warenkorb `pct` Prozent auf den Warenwert. Standard laut Ferhat 2026-12-22: 5 % ab 3, 10 % ab 6 (im Admin änderbar). */
    qtyTiers: [{ min: 3, pct: 5 }, { min: 6, pct: 10 }] as QtyTier[],
  },
};

/** Online-Zahlung über Payrexx ist aktiv, sobald Instanz und API-Secret in Vercel gesetzt sind. */
export function onlinePayment(): boolean {
  return !!(process.env.PAYREXX_INSTANCE && process.env.PAYREXX_API_SECRET);
}

export type QtyTier = { min: number; pct: number };

export type Company = typeof config.company;
