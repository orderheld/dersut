'use client';

import { useEffect, useState } from 'react';
import { chf, vatFromGross } from '@/lib/format';
import { COUNTRY_EVENT } from './PlaceFields';

/**
 * Versand, Total und MWST in der Kassen-Übersicht. Ändert sich das Lieferland
 * (Rechnungsadresse oder abweichende Lieferadresse), stimmen die Beträge sofort.
 * Der Server rechnet beim Bestellen mit denselben Regeln neu.
 */
export function KasseTotals({ base, shipCh, shipAbroad, vatRate, labels }: {
  /** Warenwert nach Rabatt (Rappen) */
  base: number;
  shipCh: number;
  shipAbroad: number;
  vatRate: number;
  labels: { shipping: string; free: string; total: string; vat: string };
}) {
  const [c, setC] = useState<{ bill: string; ship: string; other: boolean }>({ bill: 'CH', ship: 'CH', other: false });
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ prefix?: string; country?: string; other?: boolean }>).detail ?? {};
      setC((s) => ({
        bill: d.prefix === '' && d.country ? d.country : s.bill,
        ship: d.prefix === 'ship_' && d.country ? d.country : s.ship,
        other: typeof d.other === 'boolean' ? d.other : s.other,
      }));
    };
    window.addEventListener(COUNTRY_EVENT, on);
    return () => window.removeEventListener(COUNTRY_EVENT, on);
  }, []);
  const country = c.other ? c.ship : c.bill;
  const shipping = country === 'CH' ? shipCh : shipAbroad;
  const total = base + shipping;
  return (
    <>
      <div className="summary__row"><span>{labels.shipping}</span><span>{shipping ? chf(shipping) : labels.free}</span></div>
      <div className="summary__row summary__row--total"><span>{labels.total}</span><span>{chf(total)}</span></div>
      <p className="summary__vat">{labels.vat} ({chf(vatFromGross(total, vatRate))})</p>
    </>
  );
}
