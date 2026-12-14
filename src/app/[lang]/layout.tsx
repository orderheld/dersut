import type { Metadata, Viewport } from 'next';
import { settingsReady } from '@/lib/db';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header, type HeaderLabels } from '@/components/Header';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { PromoBar } from '@/components/PromoBar';
import { SourceTracker } from '@/components/SourceTracker';
import { PROMO, phoneLinks } from '@/content/promo';
import { RATGEBER_PAGE } from '@/content/ratgeber';
import { seasonFor } from '@/content/season';
import { REGIONS } from '@/content/regions';
import { getDict } from '@/i18n';
import { brand } from '@/lib/brand';
import { config, onlinePayment } from '@/lib/config';
import { companyAddressLines } from '@/lib/format';
import { chfShort } from '@/lib/shipping-text';
import { LOCALE_TAGS, OG_LOCALES, isLocale, lp, type Locale } from '@/lib/i18n';
import { getProducts } from '@/lib/products';
import { INDEX, absImage, absolute, jsonLd, returnPolicyLd, shareImage } from '@/lib/seo';
import './site.css';

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> };

// Inhaltsseiten werden beim ersten Aufruf erzeugt und dann aus dem Cache ausgeliefert (ISR).
// Änderungen im Admin und neue Bestellungen leeren den Cache sofort (revalidatePath), sonst stündlich.
export function generateStaticParams() {
  return [];
}
export const revalidate = 3600;

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  await settingsReady();
  const { lang: l } = await params;
  const lang: Locale = isLocale(l) ? l : 'de';
  const t = getDict(lang);
  return {
    metadataBase: new URL(config.siteUrl),
    title: { default: t.meta.defaultTitle, template: '%s | Dersut' },
    description: t.meta.defaultDescription,
    applicationName: 'Dersut',
    appleWebApp: { title: 'Dersut', capable: true, statusBarStyle: 'default' },
    robots: INDEX,
    // Canonical und hreflang setzt jede Seite selbst (pageMeta); Warenkorb, Kasse und 404 bekommen bewusst keine
    openGraph: { type: 'website', locale: OG_LOCALES[lang], siteName: t.meta.siteName, images: [shareImage(brand('hero_1'), t.meta.siteName)] },
    twitter: { card: 'summary_large_image' },
    formatDetection: { telephone: false },
    // Inhaberschaft für Google Search Console / Bing Webmaster Tools (Code in Vercel eintragen)
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } : undefined,
    },
  };
}

export const viewport: Viewport = { themeColor: '#002856' };

export default async function SiteLayout({ children, params }: Props) {
  await settingsReady();
  const { lang: l } = await params;
  if (!isLocale(l)) notFound();
  const lang = l;
  const t = getDict(lang);
  const products = await getProducts(true, lang);
  const c = config.company;
  const L = (path: string) => lp(lang, path);
  const season = seasonFor(lang, new Date(), onlinePayment());

  const org = {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'OnlineStore'],
    '@id': absolute('/#organization'),
    name: c.name,
    alternateName: ['Dersut Kaffee Schweiz', 'Dersut Caffè Svizzera', 'Café Dersut Suisse'],
    url: config.siteUrl,
    logo: absImage(brand('logo')),
    email: config.email.info,
    description: t.meta.orgDescription,
    ...(c.uid ? { taxID: c.uid } : {}),
    ...(c.vatNo ? { vatID: c.vatNo } : {}),
    brand: { '@type': 'Brand', name: 'Dersut Caffè', url: 'https://www.dersut.it/' },
    hasMerchantReturnPolicy: returnPolicyLd(),
    knowsLanguage: ['de-CH', 'fr-CH', 'it-CH', 'en'],
    areaServed: [
      { '@type': 'Country', name: 'Switzerland' },
      ...REGIONS.flatMap((r) => r.areas).map((name) => ({ '@type': 'AdministrativeArea', name })),
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer service',
      email: config.email.info,
      ...(c.phone ? { telephone: c.phone } : {}),
      areaServed: 'CH',
      availableLanguage: ['German', 'French', 'Italian', 'English'],
    },
    ...(c.street ? { address: { '@type': 'PostalAddress', streetAddress: c.street, postalCode: c.zip, addressLocality: c.city, addressRegion: c.zip.startsWith('40') ? 'BS' : 'BL', addressCountry: 'CH' } } : {}),
    ...(c.phone ? { telephone: c.phone } : {}),
  };

  const labels: HeaderLabels = {
    menuOpen: t.a11y.menuOpen,
    menuClose: t.a11y.menuClose,
    mainNav: t.a11y.mainNav,
    home: t.a11y.home,
    cart: t.nav.cart,
    language: t.a11y.language,
    country: t.footer.country,
    shop: t.nav.shop,
    guides: t.nav.guides,
    about: t.nav.about,
    history: t.nav.history,
    historySub: t.nav.historySub,
    quality: t.nav.quality,
    qualitySub: t.nav.qualitySub,
    certs: t.nav.certs,
    certsSub: t.nav.certsSub,
    sustainability: t.nav.sustainability,
    sustainabilitySub: t.nav.sustainabilitySub,
    distribution: t.nav.distribution,
    gastro: t.nav.gastro,
    gastroSub: t.nav.gastroSub,
    business: t.nav.business,
    office: t.nav.office,
    officeSub: t.nav.officeSub,
    contact: t.nav.contact,
  };

  return (
    <html lang={LOCALE_TAGS[lang]}>
      <body>
        <a className="skip" href="#main">{t.a11y.skip}</a>
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(org)} />

        <aside className="topbar" aria-label={t.a11y.service}>
          <div className="wrap topbar__inner">
            {season ? (
              <Link className="topbar__item topbar__item--link topbar__item--season" href={L('/shop')}>
                <Icon name="gift" /> <span className="topbar__long">{season.long}</span><span className="topbar__short">{season.short}</span>
              </Link>
            ) : (
              <span className="topbar__item"><Icon name="shield" /> {t.topbar.official}</span>
            )}
            <span className="topbar__item topbar__item--hide-sm"><Icon name="truck" /> {t.topbar.shipping}</span>
            {!season && <span className="topbar__item topbar__item--hide-md"><Icon name="cup" /> {t.topbar.since}</span>}
            <a className="topbar__item topbar__item--link topbar__item--hide-md" href={`mailto:${config.email.info}`}><Icon name="mail" /> {config.email.info}</a>
          </div>
        </aside>

        <Header lang={lang} labels={labels} />

        <main id="main">{children}</main>
        <SourceTracker lang={lang} />

        <section className="assurance" aria-label={t.a11y.benefits}>
          <div className="wrap assurance__grid">
            {(onlinePayment() ? t.assurance.map((a) => (a[0] === 'bank' ? t.pay.assurance : a)) : t.assurance).map(([icon, title, text]) => (
              <div className="assurance__item" key={title}><Icon name={icon as 'shield'} /><div><strong>{title}</strong><span>{text}</span></div></div>
            ))}
          </div>
        </section>

        <footer className="footer">
          <div className="wrap footer__grid">
            <div className="footer__brand">
              <Link className="logo logo--light" href={L('/')} aria-label={t.a11y.home}><Logo /><span className="logo__ch">{t.footer.country}</span></Link>
              <p>{t.footer.about(c.name)}</p>
              <p className="footer__since">Dal 1947 · Conegliano · Italia</p>
            </div>
            <div>
              <h2>{t.footer.shop}</h2>
              <ul>
                {products.map((p) => <li key={p.id}><Link href={L(`/shop/${p.slug}`)}>{p.name}</Link></li>)}
                <li><Link href={L('/shop')}>{t.nav.allProducts}</Link></li>
                <li><Link href={L('/versand-zahlung')}>{t.nav.shipping}</Link></li>
                <li><Link href={L('/ratgeber')}>{RATGEBER_PAGE[lang].crumb}</Link></li>
              </ul>
            </div>
            <div>
              <h2>{t.nav.business}</h2>
              <ul>
                <li><Link href={L('/gastronomie')}>{t.nav.gastro}</Link></li>
                <li><Link href={L('/firmen')}>{t.nav.office}</Link></li>
              </ul>
              <h2 className="footer__h3-2">{t.nav.regions}</h2>
              <ul>
                {REGIONS.map((r) => <li key={r.slug}><Link href={L(`/region/${r.slug}`)}>{r.text[lang].name}</Link></li>)}
              </ul>
            </div>
            <div>
              <h2>{t.footer.aboutDersut}</h2>
              <ul>
                <li><Link href={L('/geschichte')}>{t.nav.history}</Link></li>
                <li><Link href={L('/qualitaet')}>{t.nav.quality}</Link></li>
                <li><Link href={L('/zertifizierungen')}>{t.nav.certs}</Link></li>
                <li><Link href={L('/nachhaltigkeit')}>{t.nav.sustainability}</Link></li>
                <li><Link href={L('/offizieller-vertrieb')}>{t.nav.distributionLong}</Link></li>
              </ul>
            </div>
            <div>
              <h2>{t.footer.contact}</h2>
              <ul className="footer__contact">
                {companyAddressLines(t.footer.country).map((line, i) => <li key={i}>{i === 0 ? <strong>{line}</strong> : line}</li>)}
                {c.phone && <li><a href={`tel:${c.phone.replace(/[^+\d]/g, '')}`}>{c.phone}</a></li>}
                <li><a href={`mailto:${config.email.info}`}>{config.email.info}</a></li>
              </ul>
            </div>
          </div>
          <div className="wrap footer__bottom">
            <span>{t.footer.rights(new Date().getFullYear(), c.name)}</span>
            <nav aria-label={t.a11y.legal}>
              <Link href={L('/impressum')}>{t.nav.imprint}</Link>
              <Link href={L('/datenschutz')}>{t.nav.privacy}</Link>
              <Link href={L('/agb')}>{t.nav.terms}</Link>
              <a className="footer__credit" href="https://webnova.ch" target="_blank" rel="noopener">Webdesign by webnova.ch</a>
            </nav>
          </div>
        </footer>

        <PromoBar
          lang={lang}
          shopHref={L('/shop')}
          businessHref={L('/gastronomie#anfrage')}
          tel={phoneLinks(c.phone || '+41 78 673 21 47').tel}
          text={{ ...PROMO[lang], sub: PROMO[lang].sub(chfShort(config.shop.freeShippingFrom)) }}
        />
      </body>
    </html>
  );
}
