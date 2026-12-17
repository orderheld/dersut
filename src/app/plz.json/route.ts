import PLZ from '@/data/plz.json';

/** /plz.json: PLZ -> Ortschaften für die Kasse (wird erst beim Tippen der PLZ geladen) */
export const dynamic = 'force-static';

export function GET() {
  return Response.json(PLZ, { headers: { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' } });
}
