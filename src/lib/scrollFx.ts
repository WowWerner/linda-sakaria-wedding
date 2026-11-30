import { useEffect, type RefObject } from 'react';

/**
 * One shared, rAF-throttled scroll loop that writes a 0→1 progress value into a CSS variable
 * on each registered element. CSS then does the animating (transform/opacity only), so scroll
 * effects stay smooth on phones. Off-screen elements are skipped via IntersectionObserver.
 *
 *  - 'view'    0 when the element's top enters at the bottom of the screen, 1 when its bottom leaves the top.
 *  - 'through' 0 when the element's top reaches the middle of the screen, 1 when its bottom does (good for "fill as you read" lines).
 */
type Mode = 'view' | 'through';
type Entry = { el: HTMLElement; mode: Mode; name: string; visible: boolean; last: number };

const entries = new Set<Entry>();
let frame = 0;
let observer: IntersectionObserver | null = null;
const byEl = new WeakMap<Element, Entry>();

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function measure() {
  frame = 0;
  // clientHeight stays put while a phone's address bar slides; innerHeight does not.
  const vh = document.documentElement.clientHeight || window.innerHeight;
  entries.forEach((e) => {
    if (!e.visible) return;
    const r = e.el.getBoundingClientRect();
    const p = e.mode === 'view' ? clamp((vh - r.top) / (vh + r.height)) : clamp((vh * 0.5 - r.top) / Math.max(1, r.height));
    if (Math.abs(p - e.last) < 0.0005) return;
    e.last = p;
    e.el.style.setProperty(e.name, p.toFixed(4));
  });
}

const schedule = () => {
  if (!frame) frame = requestAnimationFrame(measure);
};

function ensureObserver() {
  if (observer) return observer;
  observer = new IntersectionObserver(
    (records) => {
      records.forEach((r) => {
        const e = byEl.get(r.target);
        if (e) e.visible = r.isIntersecting;
      });
      schedule();
    },
    { rootMargin: '25% 0px 25% 0px' },
  );
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  return observer;
}

export function trackScroll(el: HTMLElement, mode: Mode = 'view', name = '--vp') {
  const entry: Entry = { el, mode, name, visible: false, last: -1 };
  entries.add(entry);
  byEl.set(el, entry);
  ensureObserver().observe(el);
  schedule();
  return () => {
    entries.delete(entry);
    observer?.unobserve(el);
  };
}

export function useScrollProgress(ref: RefObject<HTMLElement>, mode: Mode = 'view', name = '--vp') {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return trackScroll(el, mode, name);
  }, [ref, mode, name]);
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
