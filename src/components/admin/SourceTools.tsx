'use client';

import { useEffect, useState } from 'react';
import { CopyButton } from '../CopyButton';

const PRESETS: { id: string; label: string; src: string; med: string }[] = [
  { id: 'wa-story', label: 'WhatsApp-Story', src: 'whatsapp', med: 'story' },
  { id: 'wa-chat', label: 'WhatsApp-Nachricht / Gruppe', src: 'whatsapp', med: 'chat' },
  { id: 'gbp-post', label: 'Google-Beitrag (Unternehmensprofil)', src: 'gbp', med: 'beitrag' },
  { id: 'gbp-site', label: 'Google-Profil: Link «Website»', src: 'gbp', med: 'profil' },
  { id: 'ig-bio', label: 'Instagram: Link im Profil', src: 'instagram', med: 'bio' },
  { id: 'ig-story', label: 'Instagram-Story', src: 'instagram', med: 'story' },
  { id: 'fb-post', label: 'Facebook-Beitrag', src: 'facebook', med: 'beitrag' },
  { id: 'mail', label: 'E-Mail / Newsletter', src: 'newsletter', med: 'email' },
  { id: 'flyer', label: 'Flyer / Plakat (QR-Code)', src: 'flyer', med: 'qr' },
  { id: 'card', label: 'Visitenkarte (QR-Code)', src: 'visitenkarte', med: 'qr' },
  { id: 'custom', label: 'Eigene Quelle …', src: '', med: '' },
];

const PAGES: [string, string][] = [
  ['/', 'Startseite'],
  ['/shop', 'Shop (alle Sorten)'],
  ['/firmen', 'Kaffee fürs Büro'],
  ['/gastronomie', 'Gastronomie'],
  ['/ratgeber', 'Ratgeber'],
];

const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export function LinkBuilder({ products = [] }: { products?: { slug: string; name: string }[] }) {
  const [preset, setPreset] = useState(PRESETS[0].id);
  const [page, setPage] = useState('/');
  const [campaign, setCampaign] = useState('');
  const [src, setSrc] = useState('');
  const [med, setMed] = useState('');
  const [qr, setQr] = useState('');
  const p = PRESETS.find((x) => x.id === preset)!;
  const source = preset === 'custom' ? slug(src) : p.src;
  const medium = preset === 'custom' ? slug(med) : p.med;
  const params = new URLSearchParams();
  if (source) params.set('utm_source', source);
  if (medium) params.set('utm_medium', medium);
  if (campaign.trim()) params.set('utm_campaign', slug(campaign));
  const url = `https://dersut.ch${page}${params.size ? `?${params}` : ''}`;

  useEffect(() => {
    let alive = true;
    import('qrcode')
      .then((Q) => Q.toDataURL(url, { margin: 2, width: 600, errorCorrectionLevel: 'M', color: { dark: '#002856', light: '#ffffff' } }))
      .then((d) => alive && setQr(d))
      .catch(() => setQr(''));
    return () => {
      alive = false;
    };
  }, [url]);

  return (
    <div className="linkgen form">
      <div className="row3">
        <label>Wo wird der Link verwendet?
          <select value={preset} onChange={(e) => setPreset(e.target.value)}>
            {PRESETS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
          </select>
        </label>
        <label>Zielseite
          <select value={page} onChange={(e) => setPage(e.target.value)}>
            {PAGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            {products.map((x) => <option key={x.slug} value={`/shop/${x.slug}`}>{x.name}</option>)}
          </select>
        </label>
        <label>Aktion / Kampagne <span className="muted">(optional)</span>
          <input value={campaign} onChange={(e) => setCampaign(e.target.value)} placeholder="z. B. Weihnachten 2026" />
        </label>
      </div>
      {preset === 'custom' && (
        <div className="row2">
          <label>Quelle<input value={src} onChange={(e) => setSrc(e.target.value)} placeholder="z. B. partner-cafe" /></label>
          <label>Art<input value={med} onChange={(e) => setMed(e.target.value)} placeholder="z. B. empfehlung" /></label>
        </div>
      )}
      <div className="linkgen__out">
        <code>{url}</code>
        <CopyButton text={url} className="btn btn--primary btn--sm" label="Link kopieren" doneLabel="Kopiert ✓" />
      </div>
      {qr && (
        <div className="linkgen__qr">
          <img src={qr} alt="QR-Code für den Link" width={140} height={140} />
          <a className="btn btn--ghost btn--sm" href={qr} download={`dersut-qr-${source || 'link'}${campaign ? '-' + slug(campaign) : ''}.png`}>QR-Code herunterladen</a>
        </div>
      )}
    </div>
  );
}

/** Eigene Besuche auf diesem Gerät nicht mitzählen (Merker im Browser) */
export function TrackSelf() {
  const [off, setOff] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      setOff(!!localStorage.getItem('ds_nt'));
    } catch {
      setOff(null);
    }
  }, []);
  if (off === null) return null;
  const toggle = () => {
    try {
      if (off) localStorage.removeItem('ds_nt');
      else localStorage.setItem('ds_nt', '1');
      setOff(!off);
    } catch {
      /* Speicher gesperrt */
    }
  };
  return (
    <p className="trackself">
      {off ? '✓ Ihre eigenen Besuche auf diesem Gerät werden nicht mitgezählt.' : 'Ihre eigenen Besuche auf diesem Gerät werden mitgezählt.'}{' '}
      <button type="button" className="btn btn--ghost btn--sm" onClick={toggle}>{off ? 'Wieder mitzählen' : 'Dieses Gerät nicht mitzählen'}</button>
    </p>
  );
}
