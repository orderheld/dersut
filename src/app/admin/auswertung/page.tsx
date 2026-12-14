import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { config } from '@/lib/config';
import { query } from '@/lib/db';
import { chf, dateCh } from '@/lib/format';

export const metadata: Metadata = { title: 'Auswertung' };
export const dynamic = 'force-dynamic';

const RANGES: [string, string, string][] = [
  ['30', 'Letzte 30 Tage', `o.created_at >= now() - interval '30 days'`],
  ['jahr', 'Dieses Jahr', `o.created_at >= date_trunc('year', now() AT TIME ZONE 'Europe/Zurich') AT TIME ZONE 'Europe/Zurich'`],
  ['alle', 'Seit Beginn', 'true'],
];

/** Bezahlte Bestellung: bezahlt oder versendet */
const PAID = `o.status IN ('paid', 'shipped')`;
/** Online-Zahlung gestartet, aber nach einer Stunde noch nicht bezahlt */
const ABORTED = `o.payment_method = 'online' AND o.status = 'open' AND o.created_at < now() - interval '1 hour'`;

type Sum = { n: number; paid_n: number; revenue: number; goods: number; customers: number; free_ship: number; cancelled: number; aborted: number };
type Pay = { method: string; n: number; paid_n: number; revenue: number };
type Prod = { name: string; qty: number; revenue: number };
type Month = { m: string; n: number; revenue: number };
type Open = { id: number; number: string; first_name: string; last_name: string; total: number; created_at: string };
type Lang = { lang: string; n: number };

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : '–');

export default async function Auswertung({ searchParams }: { searchParams: Promise<{ zeitraum?: string }> }) {
  await requireAdmin();
  const { zeitraum = 'jahr' } = await searchParams;
  const range = RANGES.find((r) => r[0] === zeitraum) ?? RANGES[1];
  const where = `NOT o.is_test AND ${range[2]}`;

  const [[s], pay, prods, months, open, langs, repeat] = await Promise.all([
    query<Sum>(`
      SELECT COUNT(*)::int AS n,
        COUNT(*) FILTER (WHERE ${PAID})::int AS paid_n,
        COALESCE(SUM(o.total) FILTER (WHERE ${PAID}), 0)::int AS revenue,
        COALESCE(SUM(o.subtotal) FILTER (WHERE ${PAID}), 0)::int AS goods,
        COUNT(DISTINCT lower(o.email))::int AS customers,
        COUNT(*) FILTER (WHERE ${PAID} AND o.shipping = 0)::int AS free_ship,
        COUNT(*) FILTER (WHERE o.status = 'cancelled')::int AS cancelled,
        COUNT(*) FILTER (WHERE ${ABORTED})::int AS aborted
      FROM orders o WHERE ${where}`),
    query<Pay>(`
      SELECT o.payment_method AS method, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE ${PAID})::int AS paid_n,
        COALESCE(SUM(o.total) FILTER (WHERE ${PAID}), 0)::int AS revenue
      FROM orders o WHERE ${where} GROUP BY 1 ORDER BY 2 DESC`),
    query<Prod>(`
      SELECT i.name, SUM(i.qty)::int AS qty, SUM(i.line_total)::int AS revenue
      FROM order_items i JOIN orders o ON o.id = i.order_id
      WHERE ${where} AND ${PAID} GROUP BY 1 ORDER BY 3 DESC`),
    query<Month>(`
      SELECT to_char(date_trunc('month', o.created_at AT TIME ZONE 'Europe/Zurich'), 'YYYY-MM') AS m,
        COUNT(*) FILTER (WHERE ${PAID})::int AS n, COALESCE(SUM(o.total) FILTER (WHERE ${PAID}), 0)::int AS revenue
      FROM orders o WHERE ${where} GROUP BY 1 ORDER BY 1 DESC LIMIT 12`),
    query<Open>(`
      SELECT o.id, o.number, o.first_name, o.last_name, o.total, o.created_at
      FROM orders o WHERE NOT o.is_test AND o.status = 'open' AND o.payment_method = 'prepay' ORDER BY o.created_at`),
    query<Lang>(`SELECT o.lang, COUNT(*)::int AS n FROM orders o WHERE ${where} GROUP BY 1 ORDER BY 2 DESC`),
    query<{ repeat: number }>(`
      SELECT COUNT(*)::int AS repeat FROM (
        SELECT lower(o.email) FROM orders o WHERE ${where} AND ${PAID} GROUP BY 1 HAVING COUNT(*) > 1) x`),
  ]);

  const avg = s.paid_n ? Math.round(s.revenue / s.paid_n) : 0;
  const maxMonth = Math.max(1, ...months.map((m) => m.revenue));
  const overdue = (o: Open) => Date.now() - new Date(o.created_at).getTime() > config.shop.paymentDays * 864e5;
  const openSum = open.reduce((a, o) => a + o.total, 0);
  const monthName = (m: string) => new Intl.DateTimeFormat('de-CH', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(m + '-15T12:00:00Z'));
  const LANG: Record<string, string> = { de: 'Deutsch', fr: 'Französisch', it: 'Italienisch', en: 'Englisch' };

  return (
    <>
      <header className="pagehead">
        <div><h1>Auswertung</h1><p className="muted">Wie läuft der Shop? Testbestellungen sind nicht mitgezählt.</p></div>
        <nav className="tabs">
          {RANGES.map(([k, label]) => <Link key={k} href={`/admin/auswertung?zeitraum=${k}`} className={range[0] === k ? 'is-active' : ''}>{label}</Link>)}
        </nav>
      </header>

      <div className="stats">
        <div className="stat stat--paid"><span>Umsatz (bezahlt)</span><strong>{chf(s.revenue)}</strong><small>inkl. MWST und Versand</small></div>
        <div className="stat stat--shipped"><span>Bezahlte Bestellungen</span><strong>{s.paid_n}</strong><small>von {s.n} eingegangenen</small></div>
        <div className="stat"><span>Ø pro Bestellung</span><strong>{chf(avg)}</strong><small>{pct(s.free_ship, s.paid_n)} mit Gratisversand</small></div>
        <div className="stat"><span>Kunden</span><strong>{s.customers}</strong><small>{repeat[0]?.repeat ?? 0} haben mehrmals bestellt</small></div>
      </div>

      <div className="grid2">
        <section className="card table-wrap">
          <table className="table">
            <thead><tr><th>Produkt (bezahlt)</th><th className="num">Stück</th><th className="num">Umsatz</th></tr></thead>
            <tbody>
              {prods.length ? prods.map((p) => <tr key={p.name}><td>{p.name}</td><td className="num">{p.qty}</td><td className="num">{chf(p.revenue)}</td></tr>)
                : <tr><td colSpan={3} className="muted">Noch keine bezahlten Bestellungen in diesem Zeitraum.</td></tr>}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2 className="card__title">Zahlung und Abbrüche</h2>
          <table className="table table--plain">
            <tbody>
              {pay.map((p) => (
                <tr key={p.method}>
                  <td>{p.method === 'online' ? 'Online-Zahlung' : 'Vorauskasse'}<br /><small className="muted">{p.n} {p.n === 1 ? 'Bestellung' : 'Bestellungen'}, {pct(p.paid_n, p.n)} bezahlt</small></td>
                  <td className="num">{chf(p.revenue)}</td>
                </tr>
              ))}
              <tr><td>Online-Zahlung abgebrochen</td><td className="num">{s.aborted}</td></tr>
              <tr><td>Storniert</td><td className="num">{s.cancelled}</td></tr>
              {langs.length > 1 && <tr><td>Sprache<br /><small className="muted">{langs.map((l) => `${LANG[l.lang] ?? l.lang} ${l.n}`).join(' · ')}</small></td><td /></tr>}
            </tbody>
          </table>
          {s.aborted > 0 && <p className="muted">Abgebrochene Online-Zahlungen sind gute Kandidaten für einen kurzen Anruf oder eine E-Mail.</p>}
        </section>
      </div>

      <section className="card">
        <h2 className="card__title">Offene Vorauskassen {open.length > 0 && <span className="muted">· {open.length} · {chf(openSum)}</span>}</h2>
        {open.length ? (
          <table className="table table--plain">
            <tbody>
              {open.map((o) => (
                <tr key={o.id}>
                  <td><Link className="ordlink" href={`/admin/bestellungen/${o.id}`}>{o.number}</Link></td>
                  <td>{o.first_name} {o.last_name}</td>
                  <td>{dateCh(o.created_at)}</td>
                  <td>{overdue(o) ? <span className="badge badge--cancelled">überfällig</span> : <span className="badge badge--open">offen</span>}</td>
                  <td className="num">{chf(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="muted">Keine offenen Vorauskassen. Alles bezahlt.</p>}
      </section>

      <section className="card">
        <h2 className="card__title">Umsatz pro Monat</h2>
        {months.length ? (
          <table className="table table--plain bars">
            <tbody>
              {months.map((m) => (
                <tr key={m.m}>
                  <td>{monthName(m.m)}</td>
                  <td className="bars__cell"><span className="bars__bar" style={{ width: `${Math.max(2, (m.revenue / maxMonth) * 100)}%` }} /></td>
                  <td className="num">{m.n} · {chf(m.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="muted">Noch keine Bestellungen in diesem Zeitraum.</p>}
      </section>
    </>
  );
}
