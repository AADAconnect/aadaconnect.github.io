import { local, KEYS } from './storage.js';
import { createEmitter } from './emitter.js';

const emitter = createEmitter();
const THEME_COLORS = { dark: '#000000', light: '#F2F2F7' };
let override = null;                     // temporary status-bar colour (e.g. matches a gradient backdrop)
const systemQuery = window.matchMedia('(prefers-color-scheme: light)');

function stored() {
  // legacy builds wrote both `appTheme` and `theme`
  return local.get(KEYS.theme) || local.get(KEYS.legacyTheme);
}
/** "Mid" is the original dark look (pale-bottomed aurora); "deep" fades that pale bottom to true black. Only meaningful in dark. */
const storedTone = () => (local.get(KEYS.themeTone) === 'deep' ? 'deep' : 'mid');
function apply(theme) {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.setAttribute('data-tone', theme === 'light' ? 'light' : storedTone());
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.remove());
  const meta = document.createElement('meta');
  meta.name = 'theme-color';
  meta.content = override || THEME_COLORS[theme];
  document.head.appendChild(meta);
  emitter.emit('change', theme);
}

export const getTheme = () => document.documentElement.getAttribute('data-theme') || 'dark';
/** 'light' | 'mid' | 'deep' — the backdrop palette in use (data-tone). */
export const getTone = () => document.documentElement.getAttribute('data-tone') || 'mid';
/** What the user picks in Settings: 'light' | 'mid' | 'dark'. */
export const getThemeMode = () => ({ light: 'light', mid: 'mid', deep: 'dark' }[getTone()] || 'mid');
export const onThemeChange = (fn) => emitter.on('change', fn);

/** Call once at boot. First launch follows the OS theme (and keeps following it until the user picks one). */
export function initTheme() {
  apply(stored() || (systemQuery.matches ? 'light' : 'dark'));
  systemQuery.addEventListener('change', (e) => { if (!stored()) apply(e.matches ? 'light' : 'dark'); });
  window.addEventListener('storage', (e) => {
    if ((e.key === KEYS.theme && e.newValue) || e.key === KEYS.themeTone) apply(stored() || 'dark');
  });
}

export function setTheme(theme) {
  const root = document.documentElement;
  root.classList.add('theme-transitioning');
  local.set(KEYS.theme, theme);
  apply(theme);
  setTimeout(() => root.classList.remove('theme-transitioning'), 280);
}
export function setThemeMode(mode) {
  if (mode !== 'light') local.set(KEYS.themeTone, mode === 'dark' ? 'deep' : 'mid');
  setTheme(mode === 'light' ? 'light' : 'dark');
}
/** Cycles Light → Mid → Dark → Light (used by the quick toggle on the control screen). */
export const toggleTheme = () => setThemeMode({ light: 'mid', mid: 'dark', dark: 'light' }[getThemeMode()]);

/** Tint the system status bar (theme-color) to match what the app draws at the top; null → back to the theme colour. */
export function setThemeColorOverride(color) {
  if (override === color) return;
  override = color;
  const value = override || THEME_COLORS[getTheme()];
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
  meta.content = value;                  // updating in place is what Chrome watches for; no flicker
}
