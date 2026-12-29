import sitemap from '@/app/sitemap';
import { config } from '@/lib/config';

export const dynamic = 'force-dynamic';

/** IndexNow-Schlüssel; dieselbe Zeichenfolge liegt als public/<key>.txt auf der Webseite */
const KEY = '2bc9d277db93eb9e895d8d8f5ea3e428';
let lastRun = 0;

/**
 * Meldet alle Sitemap-Adressen an IndexNow (Bing, Copilot/ChatGPT-Suche, Yandex, Seznam, Naver).
 * Läuft wöchentlich als Vercel-Cron (vercel.json). Mit CRON_SECRET in Vercel nur für den Cron offen,
 * sonst höchstens einmal pro Stunde.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('forbidden', { status: 403 });
  if (!secret && Date.now() - lastRun < 3600_000) return Response.json({ ok: false, reason: 'throttled' }, { status: 429 });
  lastRun = Date.now();
  const site = new URL(config.siteUrl);
  const urlList = [...new Set((await sitemap()).map((e) => e.url))].slice(0, 10000);
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: site.host, key: KEY, keyLocation: `${site.origin}/${KEY}.txt`, urlList }),
  });
  return Response.json({ ok: res.ok, status: res.status, urls: urlList.length }, { headers: { 'Cache-Control': 'no-store' } });
}
