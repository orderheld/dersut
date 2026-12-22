import type { Metadata } from 'next';
import { settingsReady } from '@/lib/db';
import { redirect } from 'next/navigation';
import { CartSync } from '@/components/CartSync';
import { CheckoutForm } from '@/components/CheckoutForm';
import { checkoutCart } from '@/lib/testcode';
import { config, onlinePayment } from '@/lib/config';
import { KasseTotals } from '@/components/KasseTotals';
import { chf } from '@/lib/format';
import { getDict } from '@/i18n';
import { asLocale, lp } from '@/lib/i18n';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await settingsReady();
  return { title: getDict(asLocale((await params).lang)).checkout.title, robots: { index: false } };
}

export default async function Kasse({ params }: Props) {
  await settingsReady();
  const lang = asLocale((await params).lang);
  const T = getDict(lang);
  const cart = await checkoutCart(lang);
  if (!cart.items.length) redirect(lp(lang, '/warenkorb'));
  const summary = (
    <>
      <h2>{T.checkout.yourOrder}</h2>
      <ul className="summary__items">
        {cart.items.map(({ product: p, qty, line }) => (
          <li key={p.id}><span>{qty} × {p.name}<br /><small>{p.subtitle}</small></span><span>{chf(line)}</span></li>
        ))}
      </ul>
      <div className="summary__row"><span>{T.cart.subtotal}</span><span>{chf(cart.subtotal)}</span></div>
      {cart.discount ? <div className={`summary__row ${cart.isTest ? 'summary__row--test' : 'summary__row--save'}`}><span>{cart.isTest ? T.cart.discount : T.cart.qtyDiscount(cart.qtyPct ?? 0)}</span><span>– {chf(cart.discount)}</span></div> : null}
      {cart.isTest ? (
        <>
          <div className="summary__row"><span>{T.cart.shipping}</span><span>{cart.shipping ? chf(cart.shipping) : T.cart.free}</span></div>
          <div className="summary__row summary__row--total"><span>{T.cart.total}</span><span>{chf(cart.total)}</span></div>
          <p className="summary__vat">{T.common.inclVatRate(cart.vatRate)} ({chf(cart.vat)})</p>
        </>
      ) : (
        <KasseTotals base={cart.subtotal - (cart.discount ?? 0)} shipCh={cart.shipping} shipAbroad={config.shop.shippingAbroad} vatRate={cart.vatRate}
          labels={{ shipping: T.cart.shipping, free: T.cart.free, total: T.cart.total, vat: T.common.inclVatRate(cart.vatRate) }} />
      )}
    </>
  );
  return (
    <section className="shopflow">
      <CartSync count={cart.items.reduce((a, i) => a + i.qty, 0)} />
      <div className="wrap">
        <h1>{T.checkout.title}</h1>
        <CheckoutForm summary={summary} initial={{}} lang={lang} online={onlinePayment()} abroadShip={chf(config.shop.shippingAbroad)} />
      </div>
    </section>
  );
}
