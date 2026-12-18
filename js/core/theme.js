import { local, KEYS } from './storage.js';
import { createEmitter } from './emitter.js';

const emitter = createEmitter();
const THEME_COLORS = { dark: '#000000', light: '#F2F2F7' };
let override = null;                     // temporary status-bar colour (e.g. matches a gradient backdrop)
const systemQuery = window.matchMedia('(prefers-color-scheme: light)');

/**
 * Three looks, chosen in Settings → Theme:
 *   light : the Light UI, light aurora backdrop
 *   mid   : the Light UI everywhere (room view, controller, sheets, docks) with the dark-blue → pale aurora backdrop
 *           on Home / Rooms / Add-device
 *   dark  : the Dark UI with a black aurora
 * `data-theme` stays 'light' | 'dark' (all existing rules key on it); `data-tone` ('light' | 'mid' | 'deep') picks the backdrop.
 */
const MODES = ['light', 'mid', 'dark'];
const THEME_OF = { light: 'light', mid: 'light', dark: 'dark' };
const TONE_OF = { light: 'light', mid: 'mid', dark: 'deep' };

/** Saved mode. Older builds stored a theme (+ tone): their dark became Mid, their "deep" became Dark. */
function storedMode() {
  const m = local.get(KEYS.themeMode);
  if (MODES.includes(m)) return m;
  const legacy = local.get(KEYS.theme) || local.get(KEYS.legacyTheme);
  if (!legacy) return null;
  if (legacy === 'light') return 'light';
  return local.get(KEYS.themeTone) === 'deep' ? 'dark' : 'mid';
}
const systemMode = () => (systemQuery.matches ? 'light' : 'dark');

function apply(mode) {
  const root = document.documentElement;
  root.setAttribute('data-theme', THEME_OF[mode]);
  root.setAttribute('data-tone', TONE_OF[mode]);
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.remove());
  const meta = document.createElement('meta');
  meta.name = 'theme-color';
  meta.content = override || THEME_COLORS[THEME_OF[mode]];
  document.head.appendChild(meta);
  emitter.emit('change', THEME_OF[mode]);
}

export const getTheme = () => document.documentElement.getAttribute('data-theme') || 'dark';
/** 'light' | 'mid' | 'deep' — the backdrop palette in use (data-tone). */
export const getTone = () => document.documentElement.getAttribute('data-tone') || 'deep';
/** What the user picks in Settings: 'light' | 'mid' | 'dark'. */
export const getThemeMode = () => ({ light: 'light', mid: 'mid', deep: 'dark' }[getTone()] || 'dark');
export const onThemeChange = (fn) => emitter.on('change', fn);

/** Call once at boot. First launch follows the OS theme (and keeps following it until the user picks one). */
export function initTheme() {
  apply(storedMode() || systemMode());
  systemQuery.addEventListener('change', () => { if (!storedMode()) apply(systemMode()); });
  window.addEventListener('storage', (e) => {
    if ([KEYS.themeMode, KEYS.theme, KEYS.themeTone].includes(e.key)) apply(storedMode() || systemMode());
  });
}

export function setThemeMode(mode) {
  if (!MODES.includes(mode)) return;
  const root = document.documentElement;
  root.classList.add('theme-transitioning');
  local.set(KEYS.themeMode, mode);
  local.set(KEYS.theme, THEME_OF[mode]);                       // keep the legacy key meaningful for older readers
  if (mode !== 'dark') local.set(KEYS.themeLastLight, mode);   // so the quick toggle can come back to Light *or* Mid
  apply(mode);
  setTimeout(() => root.classList.remove('theme-transitioning'), 280);
}
/** Legacy API: 'light' | 'dark'. */
export const setTheme = (theme) => setThemeMode(theme === 'light' ? 'light' : 'dark');
/** Quick two-state switch (control screen): Dark ⇄ your light look. Light and Mid are identical on screens without the
 *  aurora backdrop, so the toggle remembers which of the two you were on and returns to exactly that. */
export function toggleTheme() {
  const now = getThemeMode();
  if (now !== 'dark') local.set(KEYS.themeLastLight, now);
  if (now === 'dark') {
    const last = local.get(KEYS.themeLastLight);
    setThemeMode(last === 'mid' ? 'mid' : 'light');
  } else setThemeMode('dark');                                  // the light mode we are leaving was saved above
}

/** Tint the system status bar (theme-color) to match what the app draws at the top; null → back to the theme colour. */
export function setThemeColorOverride(color) {
  if (override === color) return;
  override = color;
  const value = override || THEME_COLORS[getTheme()];
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
  meta.content = value;                  // updating in place is what Chrome watches for; no flicker
}
