'use client';

import { useEffect, useRef } from 'react';

/**
 * Feiner, langsamer Schneefall in Gold und Elfenbein (nur in der Weihnachtszeit eingebunden).
 * Wenige, filigrane Eiskristalle in drei Tiefen statt vieler weisser Punkte: wirkt edel und ruhig.
 * Läuft nur, solange der Bereich sichtbar ist; bei «Bewegung reduzieren» steht ein ruhiges Standbild.
 */
type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; rot: number; vr: number; a: number; sprite: number };

const COLORS = ['rgba(236, 214, 152, 1)', 'rgba(255, 250, 238, 1)'];

/** Zeichnet einen sechsarmigen Eiskristall mit kleinen Seitenästen als Vorlage (einmal pro Grösse und Farbe). */
function crystal(size: number, color: string, blur: number, dpr: number): HTMLCanvasElement {
  const pad = blur * 2 + 2;
  const c = document.createElement('canvas');
  const s = (size + pad) * 2;
  c.width = c.height = Math.ceil(s * dpr);
  const g = c.getContext('2d')!;
  g.scale(dpr, dpr);
  g.translate(s / 2, s / 2);
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.lineWidth = Math.max(0.7, size / 9);
  if (blur) g.filter = `blur(${blur}px)`;
  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((Math.PI / 3) * i);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -size);
    // zwei Paare Seitenäste
    for (const [at, len] of [[0.45, 0.32], [0.72, 0.22]] as const) {
      g.moveTo(0, -size * at);
      g.lineTo(-size * len, -size * (at + len * 0.8));
      g.moveTo(0, -size * at);
      g.lineTo(size * len, -size * (at + len * 0.8));
    }
    g.stroke();
    g.restore();
  }
  g.beginPath();
  g.arc(0, 0, Math.max(0.8, size / 8), 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
  return c;
}

export function Snowfall({ density = 1 }: { density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Vorlagen: [fern, mittel, nah] je in Gold und Elfenbein
    const sizes = [3.4, 6, 11];
    const blurs = [0, 0, 1.2];
    const sprites = sizes.flatMap((s, i) => COLORS.map((col) => crystal(s, col, blurs[i], dpr)));

    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    const make = (anyY: boolean): Flake => {
      const layer = Math.random() < 0.55 ? 0 : Math.random() < 0.8 ? 1 : 2;
      const gold = Math.random() < 0.6 ? 0 : 1;
      return {
        x: Math.random() * w,
        y: anyY ? Math.random() * h : -20,
        r: sizes[layer],
        vy: [9, 15, 24][layer] * (0.8 + Math.random() * 0.4),
        sway: [6, 10, 16][layer] * (0.6 + Math.random() * 0.8),
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.25,
        a: [0.35, 0.55, 0.42][layer] * (0.75 + Math.random() * 0.25),
        sprite: layer * 2 + gold,
      };
    };
    const resize = () => {
      const r = host.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const n = Math.round(Math.min(70, Math.max(18, (w * h) / 16000)) * density);
      flakes = Array.from({ length: n }, () => make(true));
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        const sp = sprites[f.sprite];
        const s = sp.width / dpr;
        ctx.globalAlpha = f.a;
        ctx.save();
        ctx.translate(f.x + Math.sin(f.phase) * f.sway, f.y);
        ctx.rotate(f.rot);
        ctx.drawImage(sp, -s / 2, -s / 2, s, s);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };

    let raf = 0;
    let last = 0;
    let visible = false;
    const tick = (t: number) => {
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0);
      last = t;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.vy * dt;
        f.phase += dt * 0.6;
        f.rot += f.vr * dt;
        if (f.y > h + 20) flakes[i] = make(false);
      }
      draw();
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (still || raf || !visible || document.hidden) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    draw();
    const ro = new ResizeObserver(() => { resize(); draw(); });
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); else stop(); });
    io.observe(host);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVis);
    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [density]);

  return <canvas ref={ref} className="snowfall" aria-hidden="true" />;
}
