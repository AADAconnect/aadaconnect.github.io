/** Small animation helpers (rAF, transform/opacity friendly, reduced-motion aware). */
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/** Tween the integer shown in `el` to `to`. Safe to call repeatedly (cancels the running tween). */
export function animateNumber(el, to, duration = 650) {
  const from = Number(el.dataset.v ?? el.textContent) || 0;
  el.dataset.v = String(to);
  cancelAnimationFrame(el._raf);
  if (reduced() || from === to) { el.textContent = String(to); return; }
  const start = performance.now();
  const frame = (now) => {
    const p = Math.min(1, (now - start) / duration);
    el.textContent = String(Math.round(from + (to - from) * easeOut(p)));
    if (p < 1) el._raf = requestAnimationFrame(frame);
  };
  el._raf = requestAnimationFrame(frame);
}

/** Deterministic hash → small int (stable colours per room id). */
export function hashIndex(str, mod) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h % mod;
}

export const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches;
export const desktopQuery = window.matchMedia('(min-width: 1024px)');
