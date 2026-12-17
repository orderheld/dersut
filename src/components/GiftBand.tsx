import Link from 'next/link';
import { AWARD_TEXT, latestMedal } from '@/content/awards';
import { GIFT_TEXT, cutoffEnd, seasonFor } from '@/content/season';
import { Countdown } from './Countdown';
import { SnowOrnament } from './SnowOrnament';
import { Snowfall } from './Snowfall';
import { cutoutImage, productImage } from '@/lib/brand';
import { onlinePayment } from '@/lib/config';
import { chf } from '@/lib/format';
import { lp, type Locale } from '@/lib/i18n';
import { isSoldOut, type Product } from '@/lib/products';
import { shipText } from '@/lib/shipping-text';
import { AddToCart } from './AddToCart';
import { Icon } from './Icon';
import { Img } from './Img';
import { Medal } from './Medal';

/**
 * Weihnachtliche Geschenk-Empfehlung mit den prämierten Sorten (nur in der Saison, siehe src/content/season.ts).
 * Zeigt echte Vorteile (Goldmedaille, Herkunft, Gratisversand), keine Rabatte.
 */
export function GiftBand({ lang, products, id, showAll = true }: { lang: Locale; products: Product[]; id?: string; showAll?: boolean }) {
  const season = seasonFor(lang, new Date(), onlinePayment());
  const winners = products.filter((p) => latestMedal(p.slug));
  if (!season || winners.length === 0) return null;
  const g = shipText(GIFT_TEXT[lang]);
  const at = AWARD_TEXT[lang];
  return (
    <section className="giftband" id={id} aria-labelledby="giftband-title">
      <div className="giftband__stars" aria-hidden="true" />
      <Snowfall density={0.8} />
      <span className="giftband__frame" aria-hidden="true" />
      <div className="wrap giftband__inner">
        <div className="giftband__text">
          <SnowOrnament />
          <p className="eyebrow eyebrow--gold">{g.eyebrow}</p>
          <h2 className="h2" id="giftband-title">{g.title}</h2>
          <p className="lead">{g.lead}</p>
          <ul className="giftband__perks">
            <li><Icon name="award" /> {g.perks[0]}</li>
            <li><Icon name="shield" /> {g.perks[1]}</li>
            <li><Icon name="truck" /> {g.perks[2]}</li>
          </ul>
          {season.deadline && <p className="giftband__deadline"><Icon name="gift" /> {season.deadline}</p>}
          {season.deadline && <Countdown until={cutoffEnd()} lang={lang} />}
          {showAll && <Link className="link-arrow link-arrow--light" href={lp(lang, '/shop')}>{g.all} <Icon name="arrow" /></Link>}
        </div>
        <div className="awardband__products">
          {winners.map((p) => {
            const year = latestMedal(p.slug)!;
            const href = lp(lang, `/shop/${p.slug}`);
            return (
              <article key={p.id} className="awardcard giftcard">
                <Link href={href} className="awardcard__media">
                  <span className="giftcard__ribbon">{g.ribbon}</span>
                  <Img src={cutoutImage(productImage(p.image))} fallbackSrc={productImage(p.image)} alt={`${p.name} ${p.weight}`} />
                  <Medal year={year} label={at.medal(year)} className="medal--award" />
                </Link>
                <div className="awardcard__body">
                  <strong><Link href={href}>{p.name}</Link></strong>
                  <span>{p.notes}</span>
                  <div className="giftcard__foot">
                    <span className="price">{chf(p.price)}</span>
                    <AddToCart productId={p.id} soldOut={isSoldOut(p)} lang={lang} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
