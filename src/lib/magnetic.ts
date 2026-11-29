// Magnetic hover, as on mos.caldis.me: while the pointer is over a button (without pressing it),
// the button eases towards it. The offset is where the pointer is inside the button (-1…1 on each
// axis) times the strength in px; each frame the button closes 18% of the gap, so it glides and
// settles like a spring. It glides back when the pointer leaves.
//
// One delegated listener for the whole page (buttons come and go with every page): `.btn-primary`
// (22 px), `.btn-ghost`, `.nav-chip`, `.icon-btn` (14 px) and anything with `data-magnetic="<px>"`.
// Moves via the CSS `translate` property, so a button's own `transform` (e.g. :active scale) stays.
// Only for a fine pointer (mouse, trackpad, pen) and without reduced motion.
import { useEffect } from 'react';

const SELECTOR = '[data-magnetic], .btn-primary, .btn-ghost, .nav-chip, .icon-btn';
const EASE = 0.18;

type State = { x: number; y: number; tx: number; ty: number; frame: number };

function strengthOf(el: HTMLElement): number {
  const set = Number(el.dataset.magnetic);
  if (set > 0) return set;
  return el.classList.contains('btn-primary') ? 22 : 14;
}

export function useMagneticHover() {
  useEffect(() => {
    const fine = window.matchMedia?.('(any-pointer: fine)').matches;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduce) return;

    const states = new Map<HTMLElement, State>();
    const step = (el: HTMLElement, s: State) => {
      s.x += (s.tx - s.x) * EASE;
      s.y += (s.ty - s.y) * EASE;
      if (Math.abs(s.tx - s.x) < 0.05 && Math.abs(s.ty - s.y) < 0.05) {
        s.x = s.tx;
        s.y = s.ty;
        s.frame = 0;
      } else s.frame = requestAnimationFrame(() => step(el, s));
      el.style.translate = s.x || s.y ? `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px` : '';
      if (!s.frame && !s.x && !s.y) states.delete(el);
    };
    const kick = (el: HTMLElement, s: State) => {
      if (!s.frame) s.frame = requestAnimationFrame(() => step(el, s));
    };
    const aim = (el: HTMLElement, e: PointerEvent) => {
      let s = states.get(el);
      if (!s) states.set(el, (s = { x: 0, y: 0, tx: 0, ty: 0, frame: 0 }));
      // Measure without the current offset, so the target doesn't chase its own movement.
      const r = el.getBoundingClientRect();
      const cx = r.left - s.x + r.width / 2;
      const cy = r.top - s.y + r.height / 2;
      const k = strengthOf(el);
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      s.tx = clamp((e.clientX - cx) / Math.max(1, r.width / 2)) * k;
      s.ty = clamp((e.clientY - cy) / Math.max(1, r.height / 2)) * k;
      kick(el, s);
    };
    const release = (el: HTMLElement) => {
      const s = states.get(el);
      if (!s) return;
      s.tx = 0;
      s.ty = 0;
      kick(el, s);
    };

    let current: HTMLElement | null = null;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const el = (e.target as Element | null)?.closest<HTMLElement>(SELECTOR) ?? null;
      if (current && current !== el) release(current);
      current = el;
      if (el && !(el as HTMLButtonElement).disabled) aim(el, e);
    };
    const onLeaveWindow = () => {
      if (current) release(current);
      current = null;
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeaveWindow);
    window.addEventListener('blur', onLeaveWindow);
    return () => {
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeaveWindow);
      window.removeEventListener('blur', onLeaveWindow);
      states.forEach((s, el) => {
        cancelAnimationFrame(s.frame);
        el.style.translate = '';
      });
      states.clear();
    };
  }, []);
}
