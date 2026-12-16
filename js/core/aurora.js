/**
 * Aurora palette (tones: light · mid · deep): the colour of the Home backdrop at a given height, so the system status bar can match it.
 * KEEP IN SYNC with the vertical stops of --au-hero in css/views/dashboard/aurora.css
 * (position = fraction of the hero height; colours were sampled from the design reference).
 */
import { getTone, onThemeChange, setThemeColorOverride } from './theme.js';

const STOPS = {
  light: [[0, '#94B2C0'], [0.06, '#8EB4C3'], [0.16, '#7DA4BE'], [0.26, '#7699B4'], [0.45, '#768AAD'], [0.55, '#7385AC'], [0.65, '#8090BC'], [0.74, '#B0B6CE'], [0.84, '#DFDFEB'], [0.94, '#F0F0F5']],
  mid:   [[0, '#08090D'], [0.11, '#0B1020'], [0.16, '#1D233D'], [0.21, '#273760'], [0.26, '#354E8B'], [0.35, '#5472C5'], [0.45, '#6B89ED'], [0.55, '#89A4F6'], [0.65, '#A7B9F6'], [0.74, '#C8D6F8'], [0.84, '#E6E8F4'], [0.94, '#F0F0F5']],
  deep:  [[0, '#000000'], [0.083, '#000102'], [0.167, '#03050B'], [0.25, '#0E142D'], [0.333, '#243477'], [0.417, '#3B55C3'], [0.5, '#3D58C9'], [0.583, '#2D4093'], [0.667, '#18234F'], [0.75, '#090E1F'], [0.833, '#030409'], [0.917, '#010102']],
};

const channel = (hex, shift) => (parseInt(hex.slice(1), 16) >> shift) & 255;

/** t = scrollTop / heroHeight. Returns "#rrggbb" (linear blend between the two surrounding stops). */
export function auroraColorAt(tone, t) {
  const s = STOPS[tone] || STOPS.mid;
  if (!(t > 0)) return s[0][1];
  for (let i = 1; i < s.length; i++) {
    if (t > s[i][0]) continue;
    const [p0, c0] = s[i - 1], [p1, c1] = s[i], k = (t - p0) / (p1 - p0);
    const mix = (sh) => Math.round(channel(c0, sh) + (channel(c1, sh) - channel(c0, sh)) * k);
    return '#' + ((1 << 24) | (mix(16) << 16) | (mix(8) << 8) | mix(0)).toString(16).slice(1).toUpperCase();
  }
  return s[s.length - 1][1];
}

/**
 * Keeps the OS status bar matched to the aurora under it for a scrolling screen (used by views that don't need the
 * dashboard's own bookkeeping). start() when the view is shown, stop() when it is hidden.
 */
export function trackAuroraStatusBar(scroller) {
  let raf = 0, active = false;
  const paint = () => {
    raf = 0;
    if (!active || window.matchMedia('(min-width: 1024px)').matches) { setThemeColorOverride(null); return; }
    const h = parseFloat((getComputedStyle(scroller).backgroundSize.split(' ')[1]) || '') || 580;
    setThemeColorOverride(auroraColorAt(getTone(), scroller.scrollTop / h));
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
  scroller.addEventListener('scroll', queue, { passive: true });
  onThemeChange(queue);
  return { start() { active = true; queue(); }, stop() { active = false; paint(); } };
}
