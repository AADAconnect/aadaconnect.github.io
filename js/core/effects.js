import { local, KEYS } from './storage.js';

/**
 * Visual-effects preferences.
 *  Background Blur — blurs the screen behind sheets, menus and dialogs instead of just dimming it.
 *  It is pleasant but GPU-heavy, so it is a user setting. Until the user chooses, it defaults to ON
 *  on capable devices and OFF on low-memory / few-core devices or when the OS asks for reduced transparency.
 */
const prefersReducedTransparency = () => window.matchMedia('(prefers-reduced-transparency: reduce)').matches;

function automaticDefault() {
  if (prefersReducedTransparency()) return false;
  const memory = navigator.deviceMemory;                 // GB, Chromium only
  const cores = navigator.hardwareConcurrency || 8;
  return !(memory && memory <= 3) && cores >= 4;
}

export function getBlur() {
  const saved = local.get(KEYS.blur);
  return saved === 'on' ? true : saved === 'off' ? false : automaticDefault();
}

function apply(on) { document.documentElement.setAttribute('data-blur', on ? 'on' : 'off'); }

export function setBlur(on) { local.set(KEYS.blur, on ? 'on' : 'off'); apply(on); }
export function initEffects() { apply(getBlur()); }
