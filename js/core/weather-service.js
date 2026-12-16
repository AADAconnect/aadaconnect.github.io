/**
 * Weather state: chosen provider, saved places (each with an optional label), the active place, the
 * "account button as weather icon" flag and a small cache so the dashboard paints instantly on launch.
 * UI code only talks to this module; it never calls a provider directly.
 */
import { local, KEYS } from './storage.js';
import { createEmitter } from './emitter.js';
import { PROVIDERS, getProvider } from './weather-providers.js';

const TTL = 10 * 60 * 1000;           // data younger than this is reused
const AUTO = 15 * 60 * 1000;          // background refresh while the dashboard is open
const bus = createEmitter();

let provider = (() => { const id = local.get(KEYS.weatherProvider); return getProvider(id) ? id : null; })();
let places = (() => {
  const v = local.getJSON(KEYS.weatherPlaces, []);
  return Array.isArray(v) ? v.filter((p) => p && p.id && Number.isFinite(+p.lat) && Number.isFinite(+p.lon)) : [];
})();
let activeId = local.get(KEYS.weatherActive);
let ident = local.getBool(KEYS.weatherIdent, false);
let status = 'idle', error = '', inflight = null;
const cache = new Map(Object.entries(local.getJSON(KEYS.weatherCache, {}) || {}));

const emit = () => bus.emit('change');
const savePlaces = () => { local.setJSON(KEYS.weatherPlaces, places); local.set(KEYS.weatherActive, activeId || ''); };
function saveCache() {
  const rows = [...cache.entries()].sort((a, b) => b[1].t - a[1].t).slice(0, 12);
  local.setJSON(KEYS.weatherCache, Object.fromEntries(rows));
}
const active = () => places.find((p) => p.id === activeId) || places[0] || null;
const keyFor = (place) => `${provider}|${place.id}`;

async function refresh({ force = false } = {}) {
  const place = active(), prov = provider && getProvider(provider);
  if (!place || !prov) { status = 'idle'; emit(); return; }
  const key = keyFor(place), hit = cache.get(key);
  if (!force && hit && Date.now() - hit.t < TTL) { if (status !== 'ok') { status = 'ok'; emit(); } return; }
  if (inflight?.key === key) return inflight.promise;
  status = 'loading'; error = ''; emit();
  const isCurrent = () => { const p = active(); return !!p && provider && keyFor(p) === key; };
  const promise = prov.fetch(place)
    .then((data) => {
      cache.set(key, { t: Date.now(), data }); saveCache();
      if (place.auto && data.placeName) { place.name = data.placeName; place.auto = false; savePlaces(); }   // coordinates → readable name
      if (isCurrent()) status = 'ok';
    })
    .catch((e) => {
      if (!isCurrent()) return;
      status = 'error';
      error = e?.name === 'AbortError' ? 'Timed out' : navigator.onLine === false ? 'You’re offline' : 'Service unavailable';
    })
    .finally(() => { if (inflight?.key === key) inflight = null; emit(); });
  inflight = { key, promise };
  return promise;
}

export const weather = {
  on: (fn) => bus.on('change', fn),
  providers: () => PROVIDERS,
  providerId: () => provider,
  provider: () => (provider ? getProvider(provider) : null),
  setProvider(id) {
    if (!getProvider(id) || id === provider) return;
    provider = id; local.set(KEYS.weatherProvider, id);
    status = 'idle'; emit(); refresh();
  },
  places: () => places.slice(),
  active,
  isConfigured: () => !!(provider && places.length),
  setActive(id) { if (!places.some((p) => p.id === id)) return; activeId = id; savePlaces(); emit(); refresh(); },
  addPlace(input) {
    const dup = places.find((p) => Math.abs(p.lat - input.lat) < 0.02 && Math.abs(p.lon - input.lon) < 0.02);
    if (dup) { activeId = dup.id; savePlaces(); emit(); refresh(); return { place: dup, duplicate: true }; }
    const place = {
      id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      name: input.name, region: input.region || '', lat: +(+input.lat).toFixed(4), lon: +(+input.lon).toFixed(4),
      label: (input.label || '').trim(), auto: !!input.auto,
    };
    places.push(place); activeId = place.id; savePlaces(); emit(); refresh();
    return { place, duplicate: false };
  },
  setLabel(id, label) { const p = places.find((x) => x.id === id); if (p) { p.label = (label || '').trim(); savePlaces(); emit(); } },
  removePlace(id) {
    places = places.filter((p) => p.id !== id);
    [...cache.keys()].filter((k) => k.endsWith('|' + id)).forEach((k) => cache.delete(k)); saveCache();
    if (activeId === id) activeId = places[0]?.id || null;
    savePlaces(); if (!places.length) status = 'idle';
    emit(); refresh();
  },
  ident: () => ident,
  setIdent(on) { ident = !!on; local.set(KEYS.weatherIdent, ident); emit(); },
  current() {
    const place = active(), hit = place && provider ? cache.get(keyFor(place)) : null;
    return { place, data: hit?.data || null, updated: hit?.t || 0, status: place ? status : 'idle', error };
  },
  refresh,
  /** Keeps data fresh while the dashboard is visible. Returns a stop function. */
  startAuto() {
    const tick = () => { if (!document.hidden && weather.isConfigured()) refresh(); };
    const timer = setInterval(tick, AUTO);
    document.addEventListener('visibilitychange', tick); window.addEventListener('online', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); window.removeEventListener('online', tick); };
  },
};
