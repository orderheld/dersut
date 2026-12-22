'use client';

import { useEffect, useState } from 'react';
import { PLACE } from '@/content/place';
import { PLZ_VERSION } from '@/data/plz-version';
import type { Locale } from '@/lib/i18n';
import { Field } from './Field';
import { COUNTRIES, COUNTRY_NAMES, asCountry, type Country } from '@/lib/countries';

/** Meldet der Kasse das gewählte Land, damit Versand und Total sofort stimmen */
export const COUNTRY_EVENT = 'dersut:country';

/** PLZ -> Ortschaften (Verzeichnis der Schweizerischen Post, nur Schweiz), wird erst beim Tippen der PLZ geladen */
let plzData: Promise<Record<string, string[]>> | null = null;
const loadPlz = () => (plzData ??= fetch(`/plz.json?v=${PLZ_VERSION}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})) as Promise<Record<string, string[]>>);

/**
 * PLZ, Ort und Land in der Kasse. Nach der PLZ wird der Ort aus dem Post-Verzeichnis gewählt,
 * sodass keine falsche Kombination eingegeben werden kann (der Server prüft zusätzlich).
 */
export function PlaceFields({ lang, prefix = '', zipLabel, cityLabel, zip0, city0, country0 = 'CH', abroadShip, errZip, errCity, shipping = false }: {
  lang: Locale; prefix?: '' | 'ship_'; zipLabel: string; cityLabel: string; zip0: string; city0: string; country0?: string; abroadShip: string; errZip?: string; errCity?: string; shipping?: boolean;
}) {
  const P = PLACE[lang];
  const ac = shipping ? 'shipping ' : '';
  const [zip, setZip] = useState(zip0);
  const [city, setCity] = useState(city0);
  const [places, setPlaces] = useState<string[] | null>(null); // null = noch keine gültige PLZ
  const [country, setCountry] = useState<Country>(asCountry(country0));
  const ch = country === 'CH';
  const announce = (c: Country) => window.dispatchEvent(new CustomEvent(COUNTRY_EVENT, { detail: { prefix, country: c } }));
  useEffect(() => { announce(country); return () => { if (prefix) announce('CH'); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lookup = async (z: string, keep: string, c: Country = country) => {
    if (c !== 'CH' || !/^\d{4}$/.test(z)) return setPlaces(null);
    const list = (await loadPlz())[z];
    if (!list) return setPlaces(Object.keys(await loadPlz()).length ? [] : null); // Verzeichnis nicht geladen: Server prüft
    setPlaces(list);
    const k = keep.trim().toLowerCase();
    setCity(list.length === 1 ? list[0] : list.find((p) => p.toLowerCase() === k || p.toLowerCase().replace(/\s+[a-z]{2}$/, '') === k) ?? '');
  };
  // Nach einem Fehler vom Server: Ortsauswahl wieder anzeigen
  useEffect(() => { if (zip0) void lookup(zip0, city0); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const unknown = ch && places !== null && places.length === 0;
  return (
    <>
      <Field name={`${prefix}country`} label={P.country}>
        <>
          <select id={`${prefix}country`} name={`${prefix}country`} value={country} autoComplete={`${ac}country`}
            onChange={(ev) => { const c = asCountry(ev.target.value); setCountry(c); announce(c); void lookup(zip, city, c); }}>
            {COUNTRIES.map((c) => <option key={c} value={c}>{COUNTRY_NAMES[c][lang]}</option>)}
          </select>
          <small className="f__hint">{ch ? P.onlyCh : P.abroad(abroadShip)}</small>
        </>
      </Field>
      <Field name={`${prefix}zip`} label={zipLabel} span={2} error={errZip ?? (unknown ? P.unknownZip : undefined)}>
        <input id={`${prefix}zip`} name={`${prefix}zip`} value={zip} required inputMode="numeric" maxLength={country === 'DE' ? 5 : 4} autoComplete={`${ac}postal-code`} pattern="[0-9]*" enterKeyHint="next"
          onFocus={() => void loadPlz()}
          onChange={(ev) => { const z = ev.target.value.replace(/\D/g, '').slice(0, country === 'DE' ? 5 : 4); setZip(z); void lookup(z, city); }} />
      </Field>
      <Field name={`${prefix}city`} label={cityLabel} span={4} error={places?.length && places.includes(city) ? undefined : errCity}>
        {ch && places?.length ? (
          <select id={`${prefix}city`} name={`${prefix}city`} value={city} required autoComplete={`${ac}address-level2`} onChange={(ev) => setCity(ev.target.value)}>
            {places.length > 1 && <option value="" disabled>{P.choose}</option>}
            {places.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        ) : (
          <input id={`${prefix}city`} name={`${prefix}city`} value={city} required autoComplete={`${ac}address-level2`} autoCapitalize="words" enterKeyHint="next"
            onChange={(ev) => setCity(ev.target.value)} />
        )}
      </Field>
    </>
  );
}
