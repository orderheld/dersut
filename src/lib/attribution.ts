import 'server-only';
import { query } from './db';
import {
  classify,
  cleanTouch,
  hostOf,
  parseUa,
  type Channel,
  type OrderAttribution,
  type Touch,
} from './attribution-shared';

type HeaderLike = { get(name: string): string | null };

const SID = /^[a-f0-9]{24}$/;
const cut = (v: unknown, n = 120) => (typeof v === 'string' ? v.slice(0, n) : '');

/** Ungefähre Region aus den Angaben von Vercel (die IP-Adresse selbst wird nie gespeichert) */
function geo(h: HeaderLike) {
  let city = h.get('x-vercel-ip-city') ?? '';
  try {
    city = decodeURIComponent(city);
  } catch {
    /* unverändert lassen */
  }
  return {
    country: cut(h.get('x-vercel-ip-country') ?? '', 4).toUpperCase(),
    region: cut(h.get('x-vercel-ip-country-region') ?? '', 8).toUpperCase(),
    city: cut(city, 60),
  };
}

function pathFlags(path: string) {
  return {
    product: /\/shop\/[^/]+\/?$/.test(path),
    cart: /\/warenkorb\/?$/.test(path),
    checkout: /\/kasse\/?$/.test(path),
  };
}

/** Beginn eines Besuchs (anonym: zufällige Besuchskennung nur für diese Sitzung, keine IP) */
export async function recordVisitStart(body: Record<string, unknown>, h: HeaderLike): Promise<void> {
  const sid = cut(body.sid, 40);
  if (!SID.test(sid)) return;
  const ua = parseUa(h.get('user-agent') ?? '');
  if (ua.bot) return;
  const touch = cleanTouch(body.touch);
  if (!touch) return;
  const g = geo(h);
  const f = pathFlags(touch.land ?? '');
  await query(
    `INSERT INTO visits (sid, channel, source, medium, campaign, content, term, referrer, landing, last_path, click, device, os, browser,
       lang, browser_lang, country, region, city, visit_no, saw_product, saw_cart, saw_checkout)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
     ON CONFLICT (sid) DO NOTHING`,
    [
      sid, classify(touch), touch.src ?? '', touch.med ?? '', touch.cmp ?? '', touch.cnt ?? '', touch.trm ?? '', touch.ref ?? '', touch.land ?? '',
      touch.click ?? '', ua.device, ua.os, ua.browser, cut(body.lang, 5), cut(body.browserLang, 20), g.country, g.region, g.city,
      Math.max(1, Math.min(9999, Math.floor(Number(body.visitNo)) || 1)), f.product, f.cart, f.checkout,
    ],
  );
  // Besuchsdaten nach 13 Monaten löschen (gelegentlich, damit es nichts kostet)
  if (Math.random() < 0.02) await query(`DELETE FROM visits WHERE created_at < now() - interval '400 days'`);
}

/** Weitere Seite im selben Besuch */
export async function recordPage(body: Record<string, unknown>): Promise<void> {
  const sid = cut(body.sid, 40);
  const path = cut(body.path, 200);
  if (!SID.test(sid) || !path.startsWith('/')) return;
  const f = pathFlags(path);
  await query(
    `UPDATE visits SET pages = LEAST(pages + 1, 999), last_at = now(), last_path = $2,
       saw_product = saw_product OR $3, saw_cart = saw_cart OR $4, saw_checkout = saw_checkout OR $5
     WHERE sid = $1 AND created_at > now() - interval '2 days'`,
    [sid, path, f.product, f.cart, f.checkout],
  );
}

/** Herkunft für eine neue Bestellung: Angaben aus dem Browser (bereinigt) plus Gerät und Region aus der Anfrage */
export function buildOrderAttribution(raw: string, h: HeaderLike): { attribution: OrderAttribution; channel: Channel; channelFirst: Channel; sid: string } {
  let data: Record<string, unknown> = {};
  try {
    if (raw && raw.length < 20000) data = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    /* ungültig: ohne Browserangaben weiter */
  }
  const j = (data.journey ?? {}) as Record<string, unknown>;
  const first = cleanTouch(j.first);
  const last = cleanTouch(j.last) ?? first;
  const touches = Array.isArray(j.touches) ? j.touches.slice(-20).map(cleanTouch).filter((t): t is Touch => !!t) : [];
  const ua = parseUa(h.get('user-agent') ?? '');
  const sid = SID.test(cut(data.sid, 40)) ? cut(data.sid, 40) : '';
  const attribution: OrderAttribution = {
    first,
    last,
    touches,
    visits: Number(j.visits) > 0 ? Math.min(9999, Math.floor(Number(j.visits))) : undefined,
    sid: sid || undefined,
    pages: Number(data.pages) > 0 ? Math.min(999, Math.floor(Number(data.pages))) : undefined,
    device: ua.device,
    os: ua.os,
    browser: ua.browser,
    screen: cut(data.screen, 20) || undefined,
    browserLang: cut(data.browserLang, 20) || undefined,
    acceptLang: cut(h.get('accept-language') ?? '', 60) || undefined,
    tz: cut(data.tz, 40) || undefined,
    ...geo(h),
  };
  for (const k of Object.keys(attribution) as (keyof OrderAttribution)[]) if (attribution[k] === undefined || attribution[k] === '') delete attribution[k];
  return {
    attribution,
    channel: last ? classify(last) : 'unknown',
    channelFirst: first ? classify(first) : 'unknown',
    sid,
  };
}

export async function linkVisitToOrder(sid: string, orderId: number): Promise<void> {
  if (!SID.test(sid)) return;
  await query(`UPDATE visits SET order_id = $2, saw_checkout = true, last_at = now() WHERE sid = $1`, [sid, orderId]).catch(() => {});
}

/* ---------- Auswertung im Admin ---------- */

export type Period = '7' | '30' | '90' | '365' | 'all';
export const PERIODS: [Period, string][] = [
  ['7', '7 Tage'],
  ['30', '30 Tage'],
  ['90', '90 Tage'],
  ['365', '12 Monate'],
  ['all', 'Alles'],
];

export type Row = { key: string; visits: number; products: number; carts: number; checkouts: number; orders: number; revenue: number };

const since = (p: Period, col = 'created_at') => (p === 'all' ? 'TRUE' : `${col} >= now() - interval '${Number(p)} days'`);
const ORDER_OK = `NOT is_test AND status <> 'cancelled'`;

function merge(visits: Record<string, any>[], orders: Record<string, any>[]): Row[] {
  const map = new Map<string, Row>();
  const get = (k: string) => {
    const key = k ?? '';
    if (!map.has(key)) map.set(key, { key, visits: 0, products: 0, carts: 0, checkouts: 0, orders: 0, revenue: 0 });
    return map.get(key)!;
  };
  for (const v of visits) Object.assign(get(v.k), { visits: Number(v.n), products: Number(v.p ?? 0), carts: Number(v.c ?? 0), checkouts: Number(v.co ?? 0) });
  for (const o of orders) Object.assign(get(o.k), { orders: Number(o.n), revenue: Number(o.r) });
  return [...map.values()].sort((a, b) => b.revenue - a.revenue || b.orders - a.orders || b.visits - a.visits);
}

async function pair(visitKey: string, orderKey: string, p: Period, limit = 0, visitWhere = 'TRUE', orderWhere = 'TRUE'): Promise<Row[]> {
  const [v, o] = await Promise.all([
    query(
      `SELECT ${visitKey} AS k, COUNT(*)::int AS n, COUNT(*) FILTER (WHERE saw_product)::int AS p, COUNT(*) FILTER (WHERE saw_cart)::int AS c,
         COUNT(*) FILTER (WHERE saw_checkout)::int AS co
       FROM visits WHERE ${since(p)} AND ${visitWhere} GROUP BY 1`,
    ),
    query(`SELECT ${orderKey} AS k, COUNT(*)::int AS n, COALESCE(SUM(total),0)::bigint AS r FROM orders WHERE ${ORDER_OK} AND ${since(p)} AND ${orderWhere} GROUP BY 1`),
  ]);
  const rows = merge(v, o);
  return limit ? rows.slice(0, limit) : rows;
}

export type RecentOrder = {
  id: number;
  number: string;
  created_at: Date;
  total: number;
  status: string;
  first_name: string;
  last_name: string;
  company: string;
  channel: string;
  channel_first: string;
  attribution: OrderAttribution;
};

export async function sourceStats(p: Period, model: 'last' | 'first') {
  const chCol = model === 'first' ? `channel_first` : `channel`;
  const t = model === 'first' ? `attribution->'first'` : `attribution->'last'`;
  const [channels, campaigns, referrers, landings, devices, regions, langs, browsers, totals, recent, tracked] = await Promise.all([
    pair('channel', chCol, p),
    pair(
      `concat_ws(' / ', NULLIF(source,''), NULLIF(medium,''), NULLIF(campaign,''))`,
      `concat_ws(' / ', NULLIF(${t}->>'src',''), NULLIF(${t}->>'med',''), NULLIF(${t}->>'cmp',''))`,
      p, 25, `(source <> '' OR medium <> '' OR campaign <> '')`, `(${t}->>'src' IS NOT NULL OR ${t}->>'med' IS NOT NULL OR ${t}->>'cmp' IS NOT NULL)`,
    ),
    pair(`split_part(referrer, '/', 1)`, `split_part(COALESCE(${t}->>'ref',''), '/', 1)`, p, 20, `referrer <> ''`, `COALESCE(${t}->>'ref','') <> ''`),
    pair(`landing`, `COALESCE(${t}->>'land','')`, p, 20, `landing <> ''`, `COALESCE(${t}->>'land','') <> ''`),
    pair(`device`, `COALESCE(attribution->>'device','')`, p, 0, 'TRUE', `attribution ? 'device'`),
    pair(`CASE WHEN country = 'CH' THEN region ELSE country END`, `CASE WHEN attribution->>'country' = 'CH' THEN attribution->>'region' ELSE COALESCE(attribution->>'country','') END`, p, 30, `country <> ''`, `attribution ? 'country'`),
    pair(`lang`, `lang`, p),
    pair(`os || ' · ' || browser`, `COALESCE(attribution->>'os','') || ' · ' || COALESCE(attribution->>'browser','')`, p, 12, `device <> ''`, `attribution ? 'browser'`),
    Promise.all([
      query(`SELECT COUNT(*)::int AS n, COUNT(*) FILTER (WHERE saw_product)::int AS p, COUNT(*) FILTER (WHERE saw_cart)::int AS c, COUNT(*) FILTER (WHERE saw_checkout)::int AS co, COUNT(*) FILTER (WHERE visit_no = 1)::int AS fresh FROM visits WHERE ${since(p)}`),
      query(`SELECT COUNT(*)::int AS n, COALESCE(SUM(total),0)::bigint AS r FROM orders WHERE ${ORDER_OK} AND ${since(p)}`),
    ]),
    query<RecentOrder>(
      `SELECT id, number, created_at, total, status, first_name, last_name, company, channel, channel_first, attribution
       FROM orders WHERE ${ORDER_OK} AND ${since(p)} ORDER BY id DESC LIMIT 200`,
    ),
    query(`SELECT MIN(created_at) AS since FROM visits`),
  ]);
  const [[v], [o]] = totals;
  const recentOrders = recent.map((r) => ({ ...r, created_at: new Date(r.created_at), total: Number(r.total), attribution: (r.attribution ?? {}) as OrderAttribution }));
  // Zeit bis zur Bestellung und Anzahl Besuche (nur Bestellungen mit Angaben)
  const withData = recentOrders.filter((r) => r.attribution.first);
  const durations = withData.map((r) => r.created_at.getTime() - r.attribution.first!.t).filter((d) => d >= 0).sort((a, b) => a - b);
  const visitsBefore = withData.map((r) => r.attribution.visits ?? 1);
  return {
    channels,
    campaigns,
    referrers,
    landings,
    devices,
    regions,
    langs,
    browsers,
    totals: {
      visits: Number(v?.n ?? 0),
      products: Number(v?.p ?? 0),
      carts: Number(v?.c ?? 0),
      checkouts: Number(v?.co ?? 0),
      newVisitors: Number(v?.fresh ?? 0),
      orders: Number(o?.n ?? 0),
      revenue: Number(o?.r ?? 0),
    },
    medianTime: durations.length ? durations[Math.floor(durations.length / 2)] : null,
    avgVisits: visitsBefore.length ? visitsBefore.reduce((a, b) => a + b, 0) / visitsBefore.length : null,
    sameVisit: withData.filter((r) => (r.attribution.visits ?? 1) === 1).length,
    withData: withData.length,
    recent: recentOrders.slice(0, 50),
    trackingSince: tracked[0]?.since ? new Date(tracked[0].since) : null,
  };
}

/** Kurzfassung der Herkunft für die Bestellliste */
export function shortSource(a: OrderAttribution | null | undefined): string {
  const t = a?.last;
  return t?.cmp || (t?.ref ? hostOf(t.ref) : '') || t?.src || '';
}
