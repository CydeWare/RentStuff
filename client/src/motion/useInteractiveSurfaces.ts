import { useEffect, type RefObject } from 'react';

/** One delegated pointer controller for every card; no per-frame React renders. */
export function useInteractiveSurfaces(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let active: HTMLElement | null = null;
    let bounds: DOMRect | null = null;
    let raf = 0, x = 0, y = 0;
    const reset = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      active?.removeAttribute('data-motion-hover');
      active?.style.removeProperty('--surface-x');
      active?.style.removeProperty('--surface-y');
      active?.style.removeProperty('--surface-rx');
      active?.style.removeProperty('--surface-ry');
      active = null;
      bounds = null;
    };
    const draw = () => {
      raf = 0;
      if (!active || !bounds) return;
      const px = Math.min(1, Math.max(0, (x - bounds.left) / Math.max(1, bounds.width)));
      const py = Math.min(1, Math.max(0, (y - bounds.top) / Math.max(1, bounds.height)));
      active.style.setProperty('--surface-x', `${px * 100}%`);
      active.style.setProperty('--surface-y', `${py * 100}%`);
      active.style.setProperty('--surface-rx', `${(0.5 - py) * 6}deg`);
      active.style.setProperty('--surface-ry', `${(px - 0.5) * 7}deg`);
    };
    function move(event: PointerEvent) {
      if (!pointer.matches || event.pointerType !== 'mouse') { reset(); return; }
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-motion-surface]') : null;
      if (target !== active) {
        reset();
        if (!target || !el?.contains(target)) return;
        active = target;
        bounds = target.getBoundingClientRect();
        active.dataset.motionHover = 'true';
      }
      x = event.clientX;
      y = event.clientY;
      if (!raf && active) raf = requestAnimationFrame(draw);
    }
    el.addEventListener('pointermove', move, { passive: true });
    el.addEventListener('pointerleave', reset);
    window.addEventListener('scroll', reset, { passive: true });
    window.addEventListener('blur', reset);
    pointer.addEventListener('change', reset);
    return () => {
      reset();
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', reset);
      window.removeEventListener('scroll', reset);
      window.removeEventListener('blur', reset);
      pointer.removeEventListener('change', reset);
    };
  }, [root]);
}
