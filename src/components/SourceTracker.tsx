'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { OWN_HOSTS, PAY_HOSTS, classify, hostOf, type Journey, type Touch } from '@/lib/attribution-shared';

/**
 * Herkunft der Besucher erfassen, ohne Cookies und ohne externe Dienste.
 * Die Quelle (verweisende Seite, utm-Parameter, Klick-ID) bleibt im Browser (localStorage) und wird erst
 * mit der Bestellung an uns übermittelt. Für die Auswertung «Besuche pro Quelle» schicken wir pro Besuch
 * eine anonyme Meldung ohne IP-Adresse und ohne Kennung des Geräts. Wer «Do Not Track» oder
 * «Global Privacy Control» eingeschaltet hat, wird nicht erfasst.
 */

const KEY = 'ds_src';
const SESSION = 'ds_sess';
const OPT_OUT = 'ds_nt';
const CLICK_IDS = ['gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid', 'ttclid', 'li_fat_id', 'srsltid'] as const;
const MAX_TOUCHES = 20;
const YEAR = 365 * 864e5;

type Session = { id: string; start: number; pages: number; internal?: boolean };

function allowed(): boolean {
  try {
    const n = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (n.globalPrivacyControl || n.doNotTrack === '1' || (window as { doNotTrack?: string }).doNotTrack === '1') return false;
    if (n.webdriver) return false;
    if (localStorage.getItem(OPT_OUT)) return false;
    return true;
  } catch {
    return false;
  }
}

export function readJourney(): Journey | null {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || 'null') as Journey | null;
    if (!j || j.v !== 1 || !j.first) return null;
    if (Date.now() - j.first.t > YEAR) return null;
    return j;
  } catch {
    return null;
  }
}

export function readSession(): Session | null {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION) || 'null') as Session | null;
  } catch {
    return null;
  }
}

function currentTouch(): Touch {
  const u = new URL(location.href);
  const p = u.searchParams;
  const g = (k: string) => p.get(k)?.trim().slice(0, 120) || undefined;
  let ref: string | undefined;
  if (document.referrer) {
    try {
      const r = new URL(document.referrer);
      ref = (r.protocol === 'android-app:' ? r.host : r.host.replace(/^www\./, '')) + (r.pathname !== '/' ? r.pathname : '');
      ref = ref.slice(0, 200);
    } catch {
      /* ungültiger Referrer */
    }
  }
  const t: Touch = { t: Date.now(), ref, land: u.pathname.slice(0, 200), src: g('utm_source'), med: g('utm_medium'), cmp: g('utm_campaign'), cnt: g('utm_content'), trm: g('utm_term') };
  for (const k of CLICK_IDS) {
    const v = p.get(k);
    if (v) {
      t.click = k;
      t.clickId = v.slice(0, 200);
      break;
    }
  }
  // Kurzform für eigene Links (z. B. Flyer): ?via=flyer
  if (!t.src && p.get('via')) t.src = g('via');
  for (const k of Object.keys(t) as (keyof Touch)[]) if (t[k] === undefined) delete t[k];
  return t;
}

function send(body: Record<string, unknown>) {
  const data = JSON.stringify(body);
  try {
    if (navigator.sendBeacon && navigator.sendBeacon('/api/quelle', new Blob([data], { type: 'text/plain' }))) return;
  } catch {
    /* sendBeacon nicht verfügbar */
  }
  fetch('/api/quelle', { method: 'POST', body: data, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
}

function newId(): string {
  const a = new Uint8Array(12);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function SourceTracker({ lang }: { lang: string }) {
  const path = usePathname();

  useEffect(() => {
    if (!allowed()) return;
    try {
      let s = readSession();
      if (!s) {
        const touch = currentTouch();
        const refHost = hostOf(touch.ref);
        const hasTag = !!(touch.src || touch.med || touch.cmp || touch.click);
        // Neuer Tab von der eigenen Seite oder Rückkehr von der Zahlungsseite: kein neuer Besuch
        const internal = !hasTag && (!!refHost && (OWN_HOSTS.test(refHost) || PAY_HOSTS.test(refHost)) || /\/bestellung\//.test(location.pathname));
        s = { id: newId(), start: Date.now(), pages: 0, internal };
        sessionStorage.setItem(SESSION, JSON.stringify(s));
        if (!internal) {
          const old = readJourney();
          const direct = classify(touch) === 'direct';
          const j: Journey = old
            ? { ...old, visits: old.visits + 1, last: direct ? old.last : touch, touches: [...old.touches, touch].slice(-MAX_TOUCHES) }
            : { v: 1, first: touch, last: touch, touches: [touch], visits: 1 };
          localStorage.setItem(KEY, JSON.stringify(j));
          send({
            k: 'start',
            sid: s.id,
            touch,
            ch: classify(touch),
            visitNo: j.visits,
            lang,
            browserLang: navigator.language,
            screen: `${screen.width}x${screen.height}`,
            tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
          });
        }
      }
      if (s.internal) return;
      s.pages += 1;
      sessionStorage.setItem(SESSION, JSON.stringify(s));
      if (s.pages > 1) send({ k: 'page', sid: s.id, path });
    } catch {
      /* Speicher gesperrt (z. B. privater Modus): nichts erfassen */
    }
  }, [path, lang]);

  return null;
}

/** Verstecktes Feld im Bestellformular: übermittelt die Herkunft zusammen mit der Bestellung */
export function SourceField() {
  const [value, setValue] = useState('');
  useEffect(() => {
    try {
      if (!allowed()) return;
      const s = readSession();
      setValue(JSON.stringify({
        journey: readJourney(),
        sid: s?.id,
        pages: s?.pages,
        browserLang: navigator.language,
        screen: `${screen.width}x${screen.height}`,
        tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }));
    } catch {
      /* ohne Herkunft bestellen */
    }
  }, []);
  return <input type="hidden" name="attr" value={value} />;
}
