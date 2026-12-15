import type { Metadata } from 'next';
import Link from 'next/link';
import { LinkBuilder, TrackSelf } from '@/components/admin/SourceTools';
import { requireAdmin } from '@/lib/admin';
import { PERIODS, shortSource, sourceStats, type Period, type Row } from '@/lib/attribution';
import { CANTONS, channelLabel, durationLabel, regionLabel } from '@/lib/attribution-shared';
import { chf, dateCh } from '@/lib/format';
import { LOCALE_NAMES } from '@/lib/i18n';
import { getProducts } from '@/lib/products';

export const metadata: Metadata = { title: 'Herkunft' };

type SP = Promise<{ p?: string; m?: string }>;

const pct = (a: number, b: number) => (b > 0 ? `${((a / b) * 100).toLocaleString('de-CH', { maximumFractionDigits: a / b < 0.1 ? 1 : 0 })} %` : '–');
const num = (n: number) => n.toLocaleString('de-CH');

function Table({ title, rows, label, hint, showFunnel = false }: { title: string; rows: Row[]; label: (k: string) => React.ReactNode; hint?: string; showFunnel?: boolean }) {
  const maxRev = Math.max(1, ...rows.map((r) => r.revenue));
  return (
    <section className="card table-wrap srcbox">
      <h2>{title}</h2>
      {hint && <p className="muted small srcbox__hint">{hint}</p>}
      {!rows.length ? (
        <p className="muted srcbox__empty">Noch keine Daten in diesem Zeitraum.</p>
      ) : (
        <table className="table srctable">
          <thead>
            <tr>
              <th></th>
              <th className="num">Besuche</th>
              {showFunnel && <th className="num hide-mobile">Warenkorb</th>}
              {showFunnel && <th className="num hide-mobile">Kasse</th>}
              <th className="num">Bestell.</th>
              <th className="num">Umsatz</th>
              <th className="num hide-mobile" title="Bestellungen pro Besuch">Conv.</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>
                  <span className="srctable__label">{label(r.key)}</span>
                  {r.revenue > 0 && <i className="srcbar" style={{ width: `${(r.revenue / maxRev) * 100}%` }} />}
                </td>
                <td className="num">{num(r.visits)}</td>
                {showFunnel && <td className="num hide-mobile">{num(r.carts)}</td>}
                {showFunnel && <td className="num hide-mobile">{num(r.checkouts)}</td>}
                <td className="num"><strong>{num(r.orders)}</strong></td>
                <td className="num">{r.revenue ? chf(r.revenue) : '–'}</td>
                <td className="num hide-mobile">{r.visits ? pct(r.orders, r.visits) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default async function Sources({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const p: Period = PERIODS.some(([k]) => k === sp.p) ? (sp.p as Period) : '30';
  const m = sp.m === 'first' ? 'first' : 'last';
  const [s, products] = await Promise.all([sourceStats(p, m), getProducts(true, 'de')]);
  const t = s.totals;
  const q = (o: Partial<{ p: string; m: string }>) => `/admin/quellen?p=${o.p ?? p}&m=${o.m ?? m}`;
  const steps: [string, number][] = [
    ['Besuche', t.visits],
    ['Produkt angesehen', t.products],
    ['Warenkorb', t.carts],
    ['Kasse', t.checkouts],
    ['Bestellt', t.orders],
  ];

  return (
    <>
      <header className="pagehead">
        <div>
          <h1>Herkunft der Bestellungen</h1>
          <p className="muted">Woher Ihre Kunden kommen: Google, WhatsApp, Instagram, Werbung, Empfehlungen. Ohne Cookies und ohne fremde Tracker.</p>
        </div>
      </header>

      <div className="toolbar">
        <nav className="tabs">
          {PERIODS.map(([k, label]) => <Link key={k} href={q({ p: k })} className={p === k ? 'is-active' : ''}>{label}</Link>)}
        </nav>
        <nav className="tabs" aria-label="Zuordnung">
          <Link href={q({ m: 'last' })} className={m === 'last' ? 'is-active' : ''} title="Die Quelle, über die der Kunde zuletzt gekommen ist">Letzte Quelle</Link>
          <Link href={q({ m: 'first' })} className={m === 'first' ? 'is-active' : ''} title="Die Quelle, über die der Kunde zum ersten Mal auf dersut.ch kam">Erste Quelle</Link>
        </nav>
      </div>

      <div className="stats">
        <div className="stat"><span>Besuche</span><strong>{num(t.visits)}</strong><small>{t.visits ? `${pct(t.newVisitors, t.visits)} zum ersten Mal da` : 'noch keine'}</small></div>
        <div className="stat stat--paid"><span>Bestellungen</span><strong>{num(t.orders)}</strong><small>{t.visits ? `${pct(t.orders, t.visits)} der Besuche` : 'ohne Tests und Stornos'}</small></div>
        <div className="stat stat--shipped"><span>Umsatz</span><strong>{chf(t.revenue)}</strong><small>{t.orders ? `Ø ${chf(Math.round(t.revenue / t.orders))} pro Bestellung` : 'inkl. MWST und Versand'}</small></div>
        <div className="stat"><span>Zeit bis zur Bestellung</span><strong>{s.medianTime !== null ? durationLabel(s.medianTime) : '–'}</strong><small>{s.avgVisits !== null ? `Median · Ø ${s.avgVisits.toLocaleString('de-CH', { maximumFractionDigits: 1 })} Besuche` : 'ab dem ersten Besuch'}</small></div>
      </div>

      <section className="card funnel">
        <h2>Vom Besuch zur Bestellung</h2>
        <ol>
          {steps.map(([label, n], i) => (
            <li key={label}>
              <span>{label}</span>
              <div className="funnel__bar"><i style={{ width: `${t.visits ? Math.max(1.5, (n / t.visits) * 100) : 0}%` }} /></div>
              <strong>{num(n)}</strong>
              <small>{i === 0 ? '' : pct(n, steps[i - 1][1])}</small>
            </li>
          ))}
        </ol>
        <p className="muted small">Prozent = Anteil vom vorherigen Schritt. Besuche werden erst seit {s.trackingSince ? dateCh(s.trackingSince) : 'heute'} gezählt; ältere Bestellungen erscheinen als «Keine Angaben».</p>
      </section>

      <Table
        title={`Nach Kanal (${m === 'first' ? 'erste' : 'letzte'} Quelle)`}
        rows={s.channels}
        label={(k) => channelLabel(k)}
        showFunnel
        hint="Besuche zählen nach der Quelle des Besuchs, Bestellungen nach der gewählten Zuordnung oben."
      />

      <section className="card table-wrap srcbox">
        <h2>Bestellungen und ihre Herkunft</h2>
        {!s.recent.length ? (
          <p className="muted srcbox__empty">Keine Bestellungen in diesem Zeitraum.</p>
        ) : (
          <table className="table srctable srctable--orders">
            <thead>
              <tr><th>Bestellung</th><th>Letzte Quelle</th><th className="hide-mobile">Erste Quelle</th><th className="hide-mobile">Einstieg</th><th className="hide-mobile">Gerät · Region</th><th className="hide-mobile">Dauer</th><th className="num">Total</th></tr>
            </thead>
            <tbody>
              {s.recent.map((o) => {
                const a = o.attribution;
                return (
                  <tr key={o.id}>
                    <td><Link className="ordlink" href={`/admin/bestellungen/${o.id}#herkunft`}>{o.number}</Link><br /><span className="muted small">{dateCh(o.created_at, true)} · {o.company || `${o.first_name} ${o.last_name}`}</span></td>
                    <td><strong>{channelLabel(o.channel)}</strong>{shortSource(a) && <><br /><span className="muted small">{shortSource(a)}</span></>}</td>
                    <td className="hide-mobile">{o.channel_first === o.channel ? <span className="muted">gleich</span> : channelLabel(o.channel_first)}</td>
                    <td className="hide-mobile muted small">{a.last?.land ?? '–'}</td>
                    <td className="hide-mobile muted small">{[a.device, regionLabel(a.country, a.region, a.city)].filter(Boolean).join(' · ') || '–'}</td>
                    <td className="hide-mobile muted small">{a.first ? durationLabel(o.created_at.getTime() - a.first.t) : '–'}{a.visits ? <><br />{a.visits} {a.visits === 1 ? 'Besuch' : 'Besuche'}</> : null}</td>
                    <td className="num">{chf(o.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <div className="srcgrid">
        <Table title="Kampagnen (eigene Links)" rows={s.campaigns} label={(k) => k || '–'} hint="Quelle / Medium / Kampagne aus den markierten Links (utm)." />
        <Table title="Verweisende Webseiten" rows={s.referrers} label={(k) => k || '–'} />
        <Table title="Einstiegsseiten" rows={s.landings} label={(k) => <code>{k}</code>} />
        <Table title="Region" rows={s.regions} label={(k) => (k ? (CANTONS[k] ? `${CANTONS[k]} (${k})` : k) : 'Unbekannt')} hint="Ungefähr, aus dem Netz des Besuchers. IP-Adressen werden nicht gespeichert." />
        <Table title="Gerät" rows={s.devices} label={(k) => k || 'Unbekannt'} />
        <Table title="System · Browser" rows={s.browsers} label={(k) => k || 'Unbekannt'} />
        <Table title="Sprache der Webseite" rows={s.langs} label={(k) => LOCALE_NAMES[k as 'de'] ?? k} />
      </div>

      <section className="card" id="links">
        <h2>Links mit Quelle erstellen</h2>
        <p className="muted">WhatsApp, Instagram-Apps und das Google-Profil geben oft keine Herkunft mit. Mit einem markierten Link sehen Sie trotzdem genau, woher die Bestellung kam.</p>
        <LinkBuilder products={products.map((x) => ({ slug: x.slug, name: x.name }))} />
      </section>

      <section className="card">
        <h2>Gut zu wissen</h2>
        <ul className="srctips">
          <li><strong>Google-Unternehmensprofil:</strong> Im Profil als Website diesen Link eintragen: <code>https://dersut.ch/?utm_source=gbp&amp;utm_medium=profil</code>. Für Beiträge den Generator oben mit «Google-Beitrag» verwenden.</li>
          <li><strong>Google Ads:</strong> Automatische Tag-Kennzeichnung (gclid) eingeschaltet lassen, dann wird jede Anzeige erkannt.</li>
          <li><strong>Meta-Werbung (Facebook/Instagram):</strong> Im Werbeanzeigenmanager unter «URL-Parameter» eintragen: <code>utm_source=meta&amp;utm_medium=paid&amp;utm_campaign={'{{campaign.name}}'}</code></li>
          <li><strong>Erste und letzte Quelle:</strong> Wer zuerst über Google kommt und eine Woche später über einen WhatsApp-Link bestellt, hat Google als erste und WhatsApp als letzte Quelle. Beides steht bei jeder Bestellung.</li>
          <li><strong>Datenschutz:</strong> Keine Cookies, keine fremden Dienste, keine IP-Adressen. Wer im Browser «Do Not Track» eingeschaltet hat, wird nicht erfasst. Besuchsdaten werden nach 13 Monaten gelöscht.</li>
        </ul>
        <TrackSelf />
      </section>
    </>
  );
}
