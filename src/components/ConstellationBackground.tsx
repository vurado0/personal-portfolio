// Site background: points of light drift slowly and join into a fine network; near the pointer they
// drift towards it and link to it in the accent colour. Fixed behind everything, drawn on a canvas.
// Pauses in hidden tabs; a still frame with reduced motion or data saver; colours follow the theme.
import { useEffect, useRef } from 'react';

const LINK = 130; // px: points closer than this are joined
const REACH = 190; // px: the pointer's pull and links

type Point = { x: number; y: number; vx: number; vy: number; r: number; tw: number };

const rnd = (n: number) => {
  const s = Math.sin(n) * 10000;
  return s - Math.floor(s);
};

export function ConstellationBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

    let w = 1;
    let h = 1;
    let points: Point[] = [];
    let raf = 0;
    let last = performance.now();
    const pointer = { x: -1e4, y: -1e4, on: false };
    // Colours as "r,g,b" so alpha can vary per line.
    let line = '234,219,200';
    let accent = '217,130,43';
    let dot = '242,178,122';
    const readTheme = () => {
      const light = document.documentElement.dataset.theme === 'light';
      line = light ? '74,52,36' : '234,219,200';
      accent = light ? '138,75,18' : '217,130,43';
      dot = light ? '138,75,18' : '242,178,122';
    };

    const resize = () => {
      w = Math.max(1, window.innerWidth);
      h = Math.max(1, window.innerHeight);
      const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(140, Math.max(48, Math.floor((w * h) / 7500)));
      points = Array.from({ length: n }, (_, i) => {
        const angle = rnd(i * 4.1) * Math.PI * 2;
        const speed = 0.12 + rnd(i * 4.1 + 1) * 0.25;
        return { x: rnd(i * 9.3) * w, y: rnd(i * 9.3 + 2) * h, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: 0.8 + rnd(i * 2.7) * 1.6, tw: rnd(i * 5.5) * Math.PI * 2 };
      });
      if (still) draw(0, 0);
    };

    const draw = (t: number, dt: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const p of points) {
        if (pointer.on) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < REACH) {
            p.x += (dx / d) * (1 - d / REACH) * 0.6 * dt;
            p.y += (dy / d) * (1 - d / REACH) * 0.6 * dt;
          }
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < -20) p.x = w + 20;
        else if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        else if (p.y > h + 20) p.y = -20;
      }
      ctx.lineWidth = 0.8;
      for (let a = 0; a < points.length; a++) {
        const pa = points[a];
        for (let b = a + 1; b < points.length; b++) {
          const pb = points[b];
          const dx = pa.x - pb.x;
          const dy = pa.y - pb.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            ctx.strokeStyle = `rgba(${line},${(1 - Math.sqrt(d2) / LINK) * 0.32})`;
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pb.x, pb.y);
            ctx.stroke();
          }
        }
        if (pointer.on) {
          const d = Math.hypot(pa.x - pointer.x, pa.y - pointer.y);
          if (d < REACH) {
            ctx.strokeStyle = `rgba(${accent},${(1 - d / REACH) * 0.65})`;
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }
      points.forEach((p, i) => {
        const glow = 0.55 + Math.sin(t * 0.002 + p.tw) * 0.25;
        ctx.fillStyle = i % 4 === 0 ? `rgba(${dot},${glow})` : `rgba(${line},${glow * 0.85})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const frame = (t: number) => {
      const dt = Math.max(6, Math.min(28, t - last)) / 16;
      last = t;
      draw(t, dt);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (still || raf || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.on = true;
    };
    const onLeave = () => {
      pointer.on = false;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const themeObserver = new MutationObserver(() => {
      readTheme();
      if (still) draw(0, 0);
    });

    readTheme();
    resize();
    start();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    document.addEventListener('visibilitychange', onVisibility);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      stop();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      themeObserver.disconnect();
    };
  }, []);

  return (
    <div className="site-bg" aria-hidden="true">
      <div className="site-bg-glow" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
