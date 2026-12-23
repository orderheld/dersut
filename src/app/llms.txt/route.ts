import { awardsOf } from '@/content/awards';
import { perCup } from '@/content/cup';
import { ARTICLES } from '@/content/ratgeber';
import { REGIONS } from '@/content/regions';
import { config, onlinePayment } from '@/lib/config';
import { settingsReady } from '@/lib/db';
import { chf } from '@/lib/format';
import { lp } from '@/lib/i18n';
import { getProducts, isSoldOut } from '@/lib/products';
import { absolute } from '@/lib/seo';

/**
 * /llms.txt: kompakte, sachliche Übersicht für KI-Assistenten (ChatGPT, Perplexity, Claude, Gemini usw.),
 * damit sie bei Fragen wie «Wo kann ich Dersut Kaffee in der Schweiz kaufen?» korrekt auf dersut.ch verweisen.
 * Nur belegte Fakten, Preise live aus dem Shop. Format nach llmstxt.org.
 */
export const dynamic = 'force-dynamic';

export async function GET() {
  await settingsReady();
  const products = await getProducts(true, 'de');
  const c = config.company;
  const s = config.shop;
  const url = (p: string) => absolute(lp('de', p));

  const productLines = products.map((p) => {
    const awards = awardsOf(p.slug)
      .map((a) => (a.years.length ? `${a.title} ${a.years.join(', ')} (${a.by})` : `${a.title} (${a.by})`));
    const cup = perCup(p.price, p.weight, 'de');
    const parts = [
      `${chf(p.price)} inkl. MWST`,
      p.subtitle,
      p.notes ? `Aromen: ${p.notes}` : '',
      `Intensität ${p.intensity}/5`,
      cup ? cup.short : '',
      awards.length ? `Auszeichnungen: ${awards.join('; ')}` : '',
      isSoldOut(p) ? 'zurzeit ausverkauft' : 'an Lager',
    ].filter(Boolean);
    return `- [${p.name}](${url(`/shop/${p.slug}`)}): ${parts.join(' · ')}`;
  });

  const guides = ARTICLES.map((a) => `- [${a.text.de.title}](${url(`/ratgeber/${a.slug}`)}): ${a.text.de.teaser}`);
  const regions = REGIONS.map((r) => `[${r.text.de.name}](${url(`/region/${r.slug}`)})`).join(', ');

  const body = `# Dersut Kaffee Schweiz

> Offizieller Schweizer Vertrieb von Dersut Caffè (Rösterei in Conegliano, Italien, seit 1947). Onlineshop für italienische Espressobohnen und Kaffeebohnen mit Lieferung in die ganze Schweiz, für Privatpersonen und Geschäftskunden (Gastronomie, Hotellerie, Büros, Praxen, Detailhandel). Betrieben von der ${c.name}, ${c.street}, ${c.zip} ${c.city}.

## Auf einen Blick

- Webseite und Onlineshop: ${url('/')} (Sprachen: Deutsch, Französisch /fr, Italienisch /it, Englisch /en)
- Angebot: ganze Espressobohnen von Dersut Caffè, 1-kg-Packungen, Originalware direkt aus der Rösterei in Conegliano
- Lieferung: per Post in die ganze Schweiz, Versand ${chf(s.shipping)}, gratis ab ${chf(s.freeShippingFrom)} Bestellwert; nach Deutschland und Österreich pauschal ${chf(s.shippingAbroad)} (Einfuhrabgaben zulasten Empfänger)
- Zahlung: ${onlinePayment() ? 'online auf einer sicheren Schweizer Zahlungsseite (Payrexx) oder ' : ''}per Vorauskasse (Banküberweisung / QR-Rechnung)
- Preise in CHF inklusive ${s.vatRate} % MWST, Rechnung von einer Schweizer Firma (${c.vatNo})
- Geschenke: Lieferung an eine andere Adresse möglich (Rechnung an den Käufer, Paket an die beschenkte Person)
- Kontakt: ${config.email.info}${c.phone ? `, Telefon und WhatsApp ${c.phone}` : ''}

## Sortiment und Preise

${productLines.join('\n')}

Alle Sorten: ${url('/shop')}

## Geschäftskunden

- [Gastronomie und Hotellerie](${url('/gastronomie')}): Espresso für Restaurant, Bar, Café, Hotel; Mengenpreise und persönliche Beratung, Anfrage online
- [Büro, Praxis, Kanzlei, Detailhandel](${url('/firmen')}): Kaffeebohnen für Vollautomaten und Wiederverkauf, Lieferung nach Plan

## Über Dersut

- [Geschichte](${url('/geschichte')}): 1947 gegründet, seit 1949 von der Familie Caballini geführt, Sitz in Conegliano (Treviso)
- [Qualität und Röstung](${url('/qualitaet')})
- [Zertifizierungen und Auszeichnungen](${url('/zertifizierungen')}): u. a. Espresso Italiano Certificato (Istituto Espresso Italiano), Espresso Italiano di Qualità
- [Nachhaltigkeit](${url('/nachhaltigkeit')})
- [Offizieller Vertrieb Schweiz](${url('/offizieller-vertrieb')})
- [Versand und Zahlung](${url('/versand-zahlung')})

## Ratgeber

${guides.join('\n')}

## Regionen

Lieferung in alle Kantone, mit Seiten für ${regions}.

## Optional

- [Google-Shopping-Produktfeed](${absolute('/feeds/google-shopping.xml')})
- [Sitemap](${absolute('/sitemap.xml')})
- [Impressum](${url('/impressum')}), [AGB](${url('/agb')}), [Datenschutz](${url('/datenschutz')})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400' } });
}
