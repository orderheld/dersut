'use client';

import { useActionState, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { addToCartAction, type AddState } from '@/app/[lang]/actions';
import { getDict } from '@/i18n';
import { notifyCart } from '@/lib/cart-shared';
import { lp, type Locale } from '@/lib/i18n';
import { Icon } from './Icon';
import { QtyInput } from './QtyInput';
import './shop.css';

/**
 * `detailed` (Produktseite): Menge, «In den Warenkorb» und «Jetzt kaufen». Mit `name` und `price`
 * erscheint am Handy zusätzlich eine feste Kaufleiste unten, sobald die Kaufbox aus dem Bild ist.
 */
export function AddToCart({ productId, soldOut, lang, detailed = false, name, price }: { productId: number; soldOut: boolean; lang: Locale; detailed?: boolean; name?: string; price?: string }) {
  const t = getDict(lang).cartBtn;
  const c = getDict(lang).common;
  const [state, action, pending] = useActionState<AddState, FormData>(addToCartAction, { ok: false, n: 0 });
  const [flash, setFlash] = useState(false);
  const formId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const [barOn, setBarOn] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const withBar = detailed && !soldOut && !!price;

  // Kaufleiste nur zeigen, wenn die eigentliche Kaufbox nicht im Bild ist
  useEffect(() => {
    const el = boxRef.current;
    if (!withBar || !el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setBarOn(!e.isIntersecting), { rootMargin: '0px 0px -40px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [withBar]);

  useEffect(() => {
    document.body.classList.toggle('buybar-on', barOn);
    return () => document.body.classList.remove('buybar-on');
  }, [barOn]);

  useEffect(() => {
    if (state.n > 0) {
      notifyCart();
      setFlash(true);
      const t = setTimeout(() => setFlash(false), 2600);
      return () => clearTimeout(t);
    }
  }, [state.n]);

  if (soldOut) {
    return detailed ? (
      <div className="alert alert--err">{t.soldOutLong}</div>
    ) : (
      <button className="btn btn--ghost" disabled>{c.soldOut}</button>
    );
  }

  const label = flash ? t.added : (
    <>
      <Icon name="bag" /> {t.add}
    </>
  );

  return (
    <form action={action} id={formId}>
      <input type="hidden" name="product_id" value={productId} />
      <input type="hidden" name="lang" value={lang} />
      {detailed ? (
        <div ref={boxRef}>
          <div className="buybox">
            <QtyInput name="qty" initial={1} lang={lang} />
            <button className="btn btn--primary btn--lg" type="submit" disabled={pending}>{label}</button>
          </div>
          <button className="btn btn--outline btn--block" type="submit" name="buy_now" value="1" disabled={pending}>{t.buyNow}</button>
        </div>
      ) : (
        <>
          <input type="hidden" name="qty" value="1" />
          <button className="btn btn--primary" type="submit" disabled={pending}>{label}</button>
        </>
      )}
      {/* Direkt im <body>, damit die Meldung nicht in der (beim Antippen leicht verschobenen) Produktkarte hängt */}
      {flash && createPortal(
        <div className="toast is-in" role="status">
          <span>✓ {t.toast}</span> <a href={lp(lang, '/kasse')}>{getDict(lang).cart.checkout} <Icon name="arrow" /></a>
        </div>,
        document.body,
      )}
      {withBar && mounted && createPortal(
        <div className={`buybar${barOn ? ' is-in' : ''}`} aria-hidden={!barOn}>
          <div className="buybar__info">
            {name && <span className="buybar__name">{name}</span>}
            <span className="price buybar__price">{price}</span>
          </div>
          <button className="btn btn--primary buybar__btn" type="submit" form={formId} disabled={pending} tabIndex={barOn ? 0 : -1}>{label}</button>
        </div>,
        document.body,
      )}
      {state.error && <p className="f__err">{state.error}</p>}
    </form>
  );
}
