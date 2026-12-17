import { getOrderByNumber } from '@/lib/orders';
import { checkFailedTransaction, syncOnlinePayment } from '@/lib/payment';
import { failureKind } from '@/lib/payrexx';

export const dynamic = 'force-dynamic';

/**
 * Webhook von Payrexx (im Payrexx-Konto unter Webhooks eintragen: https://dersut.ch/api/payrexx).
 * Der Inhalt dient nur als Hinweis, welche Bestellung betroffen ist: Den Zahlungsstatus fragen wir
 * danach selbst bei Payrexx ab. So kann ein gefälschter Aufruf keine Bestellung als bezahlt markieren.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  let refs: string[] = [];
  let txId = 0;
  let txStatus = '';
  try {
    const j = JSON.parse(raw);
    const t = j?.transaction ?? {};
    refs = [t.referenceId, t.invoice?.referenceId];
    txId = Number(t.id) || 0;
    txStatus = String(t.status ?? '');
  } catch {
    // Format «Normal (PHP-Post)»: transaction[referenceId]=…
    const p = new URLSearchParams(raw);
    refs = [p.get('transaction[referenceId]'), p.get('transaction[invoice][referenceId]')].map(String);
    txId = Number(p.get('transaction[id]')) || 0;
    txStatus = String(p.get('transaction[status]') ?? '');
  }
  const number = refs.map((r) => String(r ?? '').trim()).find((r) => /^[A-Z]+-\d{2}-\d{4,}$/.test(r));
  if (number) {
    const o = await getOrderByNumber(number);
    if (o) {
      const synced = await syncOnlinePayment(o);
      // Abgelehnt, Fehler, abgebrochen: im Admin rot markieren (nach Prüfung direkt bei Payrexx)
      if (synced.status === 'open' && txId && failureKind(txStatus)) await checkFailedTransaction(synced, txId);
    }
  }
  return Response.json({ ok: true });
}
