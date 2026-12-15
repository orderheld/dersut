import { recordPage, recordVisitStart } from '@/lib/attribution';

export const dynamic = 'force-dynamic';

/** Anonyme Besuchsmeldung der Webseite (siehe SourceTracker). Antwortet immer leer, Fehler werden verschluckt. */
export async function POST(req: Request) {
  try {
    const text = await req.text();
    if (text.length > 6000) return new Response(null, { status: 204 });
    const body = JSON.parse(text) as Record<string, unknown>;
    // Nur Meldungen von der eigenen Webseite annehmen
    const origin = req.headers.get('origin') ?? req.headers.get('referer') ?? '';
    const host = req.headers.get('host') ?? '';
    if (origin && host && !origin.includes(host)) return new Response(null, { status: 204 });
    if (body.k === 'start') await recordVisitStart(body, req.headers);
    else if (body.k === 'page') await recordPage(body);
  } catch {
    /* ungültige Meldung ignorieren */
  }
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}
