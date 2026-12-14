/**
 * Herkunft von Besuchen und Bestellungen (ohne externe Tracker, ohne Cookies, ohne IP-Adressen).
 * Wird im Browser (Erfassung) und auf dem Server (Auswertung im Admin) verwendet.
 */

/** Ein Kontaktpunkt: wie jemand auf die Webseite gekommen ist */
export type Touch = {
  t: number; // Zeitpunkt (ms)
  ref?: string; // verweisende Seite (Host + Pfad, ohne Parameter)
  land?: string; // Einstiegsseite (Pfad)
  src?: string; // utm_source
  med?: string; // utm_medium
  cmp?: string; // utm_campaign
  cnt?: string; // utm_content
  trm?: string; // utm_term
  click?: string; // Art der Klick-ID: gclid, gbraid, wbraid, fbclid, msclkid, ttclid, li_fat_id, srsltid
  clickId?: string; // Klick-ID (gekürzt), z. B. für den Abgleich mit Google Ads
};

/** Im Browser gespeicherter Stand (localStorage, bleibt nur auf dem Gerät des Besuchers) */
export type Journey = {
  v: 1;
  first: Touch;
  last: Touch;
  touches: Touch[];
  visits: number;
};

export const CHANNELS = {
  google_ads: 'Google Ads',
  google_organic: 'Google Suche',
  google_shopping: 'Google Shopping (gratis)',
  google_profile: 'Google-Unternehmensprofil',
  meta_ads: 'Meta-Werbung (Facebook/Instagram)',
  facebook: 'Facebook',
  instagram: 'Instagram',
  whatsapp: 'WhatsApp',
  ai: 'KI-Assistent (ChatGPT & Co.)',
  bing: 'Bing',
  microsoft_ads: 'Microsoft Ads',
  search_other: 'Andere Suchmaschine',
  social_other: 'Andere soziale Netzwerke',
  email: 'E-Mail / Newsletter',
  qr: 'QR-Code / Flyer',
  campaign: 'Eigene Kampagne (Link)',
  referral: 'Verlinkung (andere Webseite)',
  direct: 'Direkt (Adresse eingetippt / Lesezeichen)',
  unknown: 'Unbekannt (Erfassung vom Besucher blockiert)',
} as const;

export type Channel = keyof typeof CHANNELS;

/** Bestellungen vor Einführung der Erfassung haben keinen Kanal */
export const NO_DATA = 'Keine Angaben (ältere Bestellung)';
export const channelLabel = (c: string | null | undefined): string => (c ? CHANNELS[c as Channel] ?? c : NO_DATA);

/** Eigene Adressen: Wechsel zwischen Seiten oder Rückkehr von der Zahlung ist keine neue Quelle */
export const OWN_HOSTS = /(^|\.)(dersut\.ch|dersutkaffee\.ch|vercel\.app|localhost)$/i;
/** Zahlungsseiten (Rückkehr nach dem Bezahlen) */
export const PAY_HOSTS = /(^|\.)(payrexx\.com|twint\.ch|postfinance\.ch|datatrans\.com|stripe\.com|paypal\.com|3dsecure|acs|secure)/i;

const has = (v: string | undefined, re: RegExp) => !!v && re.test(v);
const PAID = /^(cpc|ppc|paid|paidsearch|paid[_-]?social|ads?|display|banner|cpm|sponsored)$/i;
const SRC_GOOGLE = /^(google|adwords|google[_-]?ads)$/i;
const SRC_META = /^(facebook|fb|instagram|ig|meta|facebook[_-]?ads|meta[_-]?ads)$/i;

export function hostOf(ref: string | undefined): string {
  if (!ref) return '';
  return ref.replace(/^[a-z-]+:\/\//i, '').split(/[/?#]/)[0].toLowerCase().replace(/^www\./, '');
}

/** Ordnet einen Kontaktpunkt einem Kanal zu */
export function classify(t: Touch | null | undefined): Channel {
  if (!t) return 'unknown';
  const src = (t.src ?? '').toLowerCase();
  const med = (t.med ?? '').toLowerCase();
  const cmp = (t.cmp ?? '').toLowerCase();
  const ref = (t.ref ?? '').toLowerCase();
  const host = hostOf(ref);

  // 1. Bezahlte Klicks (eindeutige Klick-IDs der Werbenetzwerke)
  if (t.click === 'gclid' || t.click === 'gbraid' || t.click === 'wbraid') return 'google_ads';
  if (t.click === 'msclkid') return 'microsoft_ads';
  if (has(med, PAID) && SRC_GOOGLE.test(src)) return 'google_ads';
  if (has(med, PAID) && SRC_META.test(src)) return 'meta_ads';
  if (t.click === 'fbclid' && has(med, PAID)) return 'meta_ads';
  if (has(med, PAID) && /^(bing|microsoft)$/i.test(src)) return 'microsoft_ads';

  // 2. Eigene Links mit Kennzeichnung (utm_…)
  if (src || med || cmp) {
    if (/whatsapp|^wa$/.test(src) || /whatsapp/.test(med)) return 'whatsapp';
    if (/^(gbp|gmb|google[_-]?(business|profil|profile|maps|my[_-]?business)|maps)$/.test(src) || /^(gbp|gmb|profil|profile|business[_-]?profile|google[_-]?profil)$/.test(med) || /^(gbp|gmb|google[_-]?profil)/.test(cmp)) return 'google_profile';
    if (/^(instagram|ig)$/.test(src)) return 'instagram';
    if (/^(facebook|fb|meta|m\.facebook\.com)$/.test(src)) return 'facebook';
    if (/chatgpt|openai|perplexity|gemini|copilot|claude/.test(src)) return 'ai';
    if (/^(e-?mail|newsletter|mail)$/.test(med) || /newsletter|mailchimp|brevo|e-?mail/.test(src)) return 'email';
    if (/^(qr|qr[_-]?code|print|flyer|offline|visitenkarte|plakat)$/.test(med) || /^(qr|flyer|print)/.test(src)) return 'qr';
    if (/^(linkedin|tiktok|youtube|x|twitter|pinterest|threads|reddit)$/.test(src)) return 'social_other';
    if (SRC_GOOGLE.test(src) && /^(organic|seo)$/.test(med)) return 'google_organic';
    if (/^(bing)$/.test(src)) return 'bing';
  }

  // 3. Verweisende Seite
  if (host) {
    if (/(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|claude\.ai|you\.com|poe\.com|deepseek\.com|mistral\.ai)$/.test(host)) return 'ai';
    if (/(^|\.)(business\.google\.com|g\.page|maps\.app\.goo\.gl|goo\.gl)$/.test(host) || /^maps\.google\./.test(host) || (/^google\./.test(host) && /\/maps/.test(ref))) return 'google_profile';
    if (host === 'com.google.android.apps.maps') return 'google_profile';
    if (/^(google\.[a-z.]+|com\.google\.android\.googlequicksearchbox|com\.google\.android\.gm)$/.test(host) || /(^|\.)google\.[a-z.]+$/.test(host)) {
      if (host === 'com.google.android.gm' || /^mail\.google\./.test(host)) return 'email';
      if (t.click === 'srsltid') return 'google_shopping';
      return 'google_organic';
    }
    if (/(^|\.)bing\.com$/.test(host)) return 'bing';
    if (/(^|\.)(duckduckgo\.com|search\.yahoo\.com|yahoo\.com|ecosia\.org|qwant\.com|startpage\.com|search\.brave\.com|yandex\.[a-z]+|baidu\.com|search\.ch|swisscows\.ch|kagi\.com)$/.test(host)) return 'search_other';
    if (/(^|\.)(whatsapp\.com|wa\.me|whatsapp\.net)$/.test(host) || /whatsapp/.test(host)) return 'whatsapp';
    if (/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/.test(host) || host === 'com.facebook.katana') return 'facebook';
    if (/(^|\.)instagram\.com$/.test(host) || host === 'com.instagram.android') return 'instagram';
    if (/(^|\.)(linkedin\.com|lnkd\.in|t\.co|x\.com|twitter\.com|tiktok\.com|youtube\.com|youtu\.be|pinterest\.[a-z.]+|pin\.it|reddit\.com|threads\.net|threads\.com|snapchat\.com)$/.test(host)) return 'social_other';
    if (/(^|\.)(outlook\.live\.com|outlook\.office\.com|outlook\.office365\.com|mail\.yahoo\.com|gmx\.[a-z]+|web\.de|bluewin\.ch|webmail\.[a-z.]+|mail\.[a-z.]+|proton\.me|icloud\.com)$/.test(host)) return 'email';
    return 'referral';
  }

  if (t.click === 'fbclid') return 'facebook';
  if (t.click === 'ttclid' || t.click === 'li_fat_id') return 'social_other';
  if (t.click === 'srsltid') return 'google_shopping';
  if (src || med || cmp) return 'campaign';
  return 'direct';
}

/** Kurze, lesbare Beschreibung eines Kontaktpunkts, z. B. «google / cpc · Kampagne herbst» */
export function touchDetail(t: Touch | null | undefined): string {
  if (!t) return '';
  const parts: string[] = [];
  if (t.src || t.med) parts.push([t.src, t.med].filter(Boolean).join(' / '));
  if (t.cmp) parts.push(`Kampagne «${t.cmp}»`);
  if (t.cnt) parts.push(`Inhalt «${t.cnt}»`);
  if (t.trm) parts.push(`Suchbegriff «${t.trm}»`);
  if (t.ref) parts.push(`von ${t.ref}`);
  if (t.click) parts.push(`${t.click}-Klick`);
  return parts.join(' · ');
}

/** Gespeicherte Herkunft einer Bestellung (orders.attribution) */
export type OrderAttribution = {
  first?: Touch;
  last?: Touch;
  touches?: Touch[];
  visits?: number;
  sid?: string;
  pages?: number; // angesehene Seiten im Bestell-Besuch
  device?: string;
  os?: string;
  browser?: string;
  screen?: string;
  browserLang?: string;
  acceptLang?: string;
  country?: string;
  region?: string;
  city?: string;
  tz?: string;
};

/** Gerät, Betriebssystem und Browser grob aus dem User-Agent */
export function parseUa(ua: string): { device: string; os: string; browser: string; bot: boolean } {
  const s = ua || '';
  const bot = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|node-fetch|axios|vercel-|google-inspectiontool|chrome-lighthouse/i.test(s);
  const device = /ipad|tablet|kindle|silk|playbook|(android(?!.*mobile))/i.test(s) ? 'Tablet' : /mobi|iphone|ipod|android.*mobile|windows phone/i.test(s) ? 'Handy' : 'Computer';
  let os = 'Andere';
  if (/iphone|ipad|ipod/i.test(s)) os = 'iOS';
  else if (/android/i.test(s)) os = 'Android';
  else if (/windows/i.test(s)) os = 'Windows';
  else if (/mac os x|macintosh/i.test(s)) os = 'macOS';
  else if (/cros/i.test(s)) os = 'ChromeOS';
  else if (/linux/i.test(s)) os = 'Linux';
  let browser = 'Andere';
  if (/FBAN|FBAV|FB_IAB/i.test(s)) browser = 'Facebook-App';
  else if (/Instagram/i.test(s)) browser = 'Instagram-App';
  else if (/WhatsApp/i.test(s)) browser = 'WhatsApp-App';
  else if (/GSA\//i.test(s)) browser = 'Google-App';
  else if (/Edg\//i.test(s)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(s)) browser = 'Opera';
  else if (/SamsungBrowser/i.test(s)) browser = 'Samsung Internet';
  else if (/Firefox|FxiOS/i.test(s)) browser = 'Firefox';
  else if (/Chrome|CriOS/i.test(s)) browser = 'Chrome';
  else if (/Safari/i.test(s)) browser = 'Safari';
  return { device, os, browser, bot };
}

/** Kantonskürzel (ISO 3166-2:CH) zu Namen */
export const CANTONS: Record<string, string> = {
  AG: 'Aargau', AI: 'Appenzell Innerrhoden', AR: 'Appenzell Ausserrhoden', BE: 'Bern', BL: 'Basel-Landschaft', BS: 'Basel-Stadt',
  FR: 'Freiburg', GE: 'Genf', GL: 'Glarus', GR: 'Graubünden', JU: 'Jura', LU: 'Luzern', NE: 'Neuenburg', NW: 'Nidwalden', OW: 'Obwalden',
  SG: 'St. Gallen', SH: 'Schaffhausen', SO: 'Solothurn', SZ: 'Schwyz', TG: 'Thurgau', TI: 'Tessin', UR: 'Uri', VD: 'Waadt', VS: 'Wallis',
  ZG: 'Zug', ZH: 'Zürich',
};

export function regionLabel(country?: string, region?: string, city?: string): string {
  if (!country) return '';
  const canton = country === 'CH' && region ? CANTONS[region] ?? region : region;
  const land = country === 'CH' ? '' : country;
  return [city, canton, land].filter(Boolean).join(', ');
}

/** Dauer lesbar, z. B. «3 Tage, 4 Std.» oder «12 Min.» */
export function durationLabel(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '';
  const min = Math.round(ms / 60000);
  if (min < 1) return 'unter 1 Min.';
  if (min < 60) return `${min} Min.`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} Std. ${min % 60} Min.`;
  const d = Math.floor(h / 24);
  return `${d} ${d === 1 ? 'Tag' : 'Tage'}${h % 24 ? `, ${h % 24} Std.` : ''}`;
}

/** Bereinigt einen Kontaktpunkt aus dem Browser (nie ungeprüft speichern) */
export function cleanTouch(x: unknown): Touch | undefined {
  if (!x || typeof x !== 'object') return undefined;
  const o = x as Record<string, unknown>;
  const s = (k: string, n = 120) => (typeof o[k] === 'string' && o[k] ? String(o[k]).slice(0, n) : undefined);
  const t = Number(o.t);
  if (!Number.isFinite(t) || t < 1.7e12 || t > Date.now() + 864e5) return undefined;
  const touch: Touch = { t, ref: s('ref', 200), land: s('land', 200), src: s('src'), med: s('med'), cmp: s('cmp'), cnt: s('cnt'), trm: s('trm'), click: s('click', 20), clickId: s('clickId', 200) };
  for (const k of Object.keys(touch) as (keyof Touch)[]) if (touch[k] === undefined) delete touch[k];
  return touch;
}
