'use client';

import { useEffect, useState } from 'react';
import type { Locale } from '@/lib/i18n';
import { Icon } from './Icon';

/** Echter Bestellschluss (aus src/content/season.ts) als laufende Restzeit. Verschwindet nach Ablauf von selbst. */
const T: Record<Locale, { lead: string; d: (n: number) => string; h: string; m: string }> = {
  de: { lead: 'Bestellschluss für Weihnachten in', d: (n) => (n === 1 ? '1 Tag' : `${n} Tagen`), h: 'Std.', m: 'Min.' },
  fr: { lead: 'Dernier délai pour Noël dans', d: (n) => (n === 1 ? '1 jour' : `${n} jours`), h: 'h', m: 'min' },
  it: { lead: 'Ultimo giorno per Natale tra', d: (n) => (n === 1 ? '1 giorno' : `${n} giorni`), h: 'ore', m: 'min' },
  en: { lead: 'Christmas order deadline in', d: (n) => (n === 1 ? '1 day' : `${n} days`), h: 'h', m: 'min' },
};

export function Countdown({ until, lang, className = '' }: { until: string; lang: Locale; className?: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const end = new Date(until).getTime();
    const upd = () => setLeft(end - Date.now());
    upd();
    const id = setInterval(upd, 30_000);
    return () => clearInterval(id);
  }, [until]);
  if (left === null || left <= 0) return null;
  const t = T[lang];
  const mins = Math.floor(left / 60_000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  const text = d > 0 ? `${t.d(d)} ${h} ${t.h}` : `${h} ${t.h} ${m} ${t.m}`;
  return (
    <p className={`countdown ${className}`} role="timer">
      <Icon name="clock" /> <span>{t.lead}</span> <strong>{text}</strong>
    </p>
  );
}
