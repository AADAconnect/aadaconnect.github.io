/**
 * Weather UI for the dashboard: the swipeable weather card, the account-button "weather orb", and the
 * Settings → Additional Services → Weather flow (service, locations, labels).
 * All clicks are delegated through [data-wx] so this module stays independent of the dashboard's action map.
 */
import { weather } from '../../core/weather-service.js';
import { getProvider } from '../../core/weather-providers.js';
import { escapeHtml as esc } from '../../core/dom.js';
import { toast } from '../../core/toast.js';
import { haptics } from '../../core/haptics.js';
import { confirmDialog } from '../../ui/confirm.js';

/* ───────────── helpers ───────────── */
const rnd = (a, b) => a + Math.random() * (b - a);
const f = (n, d = 1) => n.toFixed(d);
const rows = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join('');

const LEVEL = (d, names) => names[Math.max(1, d.level || 1) - 1];
function describe(d) {
  switch (d.kind) {
    case 'clear': return d.isDay ? 'Sunny' : 'Clear night';
    case 'partly': return 'Partly cloudy';
    case 'cloudy': return 'Cloudy';
    case 'fog': return 'Foggy';
    case 'storm': return 'Thunderstorm';
    case 'rain': return LEVEL(d, ['Light rain', 'Rain', 'Heavy rain']);
    case 'snow': return LEVEL(d, ['Light snow', 'Snow', 'Heavy snow']);
    default: return 'Weather';
  }
}
const t12 = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const ago = (t) => { if (!t) return ''; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'Just now' : m < 60 ? `${m}m ago` : `${Math.round(m / 60)}h ago`; };
const fmtCoords = (lat, lon) => `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
const placeTitle = (p) => p.label || p.name;
const placeSub = (p) => (p.label ? [p.name, p.region] : [p.region]).filter(Boolean).join(', ') || fmtCoords(p.lat, p.lon);
function parseCoords(text) {
  const m = /^\s*(-?\d{1,3}(?:\.\d+)?)\s*[,;/\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(text);
  if (!m) return null;
  const lat = +m[1], lon = +m[2];
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

/* ───────────── animated scenes (weather card background) ───────────── */
const drops = (n) => rows(n, () => `<i style="--x:${f(rnd(0, 100))}%;--d:${f(-rnd(0, 2), 2)}s;--t:${f(rnd(0.55, 0.95), 2)}s;--h:${Math.round(rnd(12, 22))}px"></i>`);
const flakes = (n) => rows(n, () => `<i style="--x:${f(rnd(0, 100))}%;--d:${f(-rnd(0, 9))}s;--t:${f(rnd(6, 11))}s;--s:${f(rnd(2.5, 5.5))}px;--w:${Math.round(rnd(-22, 22))}px"></i>`);
const stars = (n) => `<div class="fx-stars">${rows(n, () => `<i style="left:${f(rnd(4, 96))}%;top:${f(rnd(4, 55))}%;--d:${f(-rnd(0, 4))}s;--s:${f(rnd(1.5, 3))}px"></i>`)}</div>`;
const cloud = (cls) => `<div class="fx-cloud ${cls}"><i></i></div>`;
const SUN = '<div class="fx-sun"><div class="fx-rays"></div><div class="fx-core"></div></div>';
const MOON = '<div class="fx-moon"></div>';

function scene(kind, isDay, level) {
  const sky = isDay ? SUN : MOON + stars(16);
  switch (kind) {
    case 'clear': return sky;
    case 'partly': return sky + cloud('c3') + cloud('c1');
    case 'cloudy': return (isDay ? '' : stars(6)) + cloud('c3') + cloud('c2') + cloud('c1');
    case 'fog': return cloud('c2') + '<div class="fx-fog"><i></i><i></i><i></i></div>';
    case 'rain': return cloud('c3 dark') + cloud('c2 dark') + cloud('c1 dark') + `<div class="fx-rain">${drops([16, 26, 38][level - 1] || 26)}</div>`;
    case 'storm': return cloud('c3 dark') + cloud('c2 dark') + cloud('c1 dark') + `<div class="fx-rain">${drops(42)}</div><div class="fx-bolt"></div><div class="fx-flash"></div>`;
    case 'snow': return cloud('c3 pale') + cloud('c2 pale') + cloud('c1 pale') + `<div class="fx-snow">${flakes([14, 22, 32][level - 1] || 22)}</div>`;
    default: return '';
  }
}

/* ───────────── the account-button orb (sun · clouds · rain · bolt) ───────────── */
const ORB = `<span class="wx-orb" data-ref="wxOrb" data-kind="clear" data-day="1" data-sky="clear-d" aria-hidden="true">
  <span class="wo-sky"></span>
  <span class="wo-stars"><i></i><i></i><i></i></span>
  <span class="wo-sun"></span><span class="wo-moon"></span>
  <span class="wo-cloud c"><i></i></span><span class="wo-cloud b"><i></i></span><span class="wo-cloud a"><i></i></span>
  <span class="wo-fog"><i></i><i></i><i></i></span>
  <span class="wo-rain">${rows(6, (i) => `<i style="--x:${2 + i * 4.4}px;--d:${f(-i * 0.13, 2)}s"></i>`)}</span>
  <span class="wo-snow">${rows(5, (i) => `<i style="--x:${3 + i * 5.5}px;--d:${f(-i * 0.5)}s"></i>`)}</span>
  <span class="wo-bolt"></span>
</span>`;

export function createWeatherUI({ el, ref, sheets }) {
  const track = ref('ovTrack');
  const dots = [...el.querySelectorAll('.ov-dot')];
  const card = ref('wxCard');
  ref('profileBtn').insertAdjacentHTML('afterbegin', ORB);
  const orb = ref('wxOrb');
  let stopAuto = null;

  /* ───────────── card + orb rendering ───────────── */
  function renderCard() {
    const on = weather.isConfigured();
    ref('ovDeck').classList.toggle('has-wx', on);
    if (!on) { renderOrb(null); return; }
    const cur = weather.current(), d = cur.data;
    const kind = d ? d.kind : 'cloudy', isDay = d ? d.isDay : true, level = d ? d.level : 0;
    const sig = `${kind}|${isDay}|${level}`;
    if (card.dataset.sig !== sig) {                                  // rebuild the scene only when the weather really changed
      card.dataset.sig = sig; card.dataset.kind = kind; card.dataset.day = isDay ? '1' : '0';
      card.dataset.sky = `${kind}-${isDay ? 'd' : 'n'}`;
      ref('wxFx').innerHTML = scene(kind, isDay, level);
    }
    card.classList.toggle('is-loading', cur.status === 'loading' && !d);
    ref('wxLoc').textContent = cur.place ? placeTitle(cur.place) : 'Weather';
    ref('wxRefresh').classList.toggle('spin', cur.status === 'loading');
    ref('wxTemp').textContent = d && d.temp !== null ? d.temp : '–';

    if (d) {
      ref('wxDesc').textContent = describe(d);
      ref('wxFeels').textContent = d.feels !== null && d.feels !== d.temp ? `Feels like ${d.feels}°` : (cur.place ? placeSub(cur.place) : '');
      ref('wxStats').innerHTML = stats(d);
      ref('wxUpd').textContent = cur.status === 'error' ? `${cur.error} · ${ago(cur.updated)}` : cur.status === 'loading' ? 'Updating…' : ago(cur.updated);
    } else {
      ref('wxDesc').textContent = cur.status === 'error' ? 'Couldn’t load weather' : 'Loading weather…';
      ref('wxFeels').textContent = cur.status === 'error' ? `${cur.error} — tap ↻ to retry` : '';
      ref('wxStats').innerHTML = '';
      ref('wxUpd').textContent = '';
    }
    renderOrb(d);
  }
  function stats(d) {
    const item = (icon, label, value) => `<div class="wx-stat"><span><i class="fa-solid ${icon}"></i>${label}</span><b>${value}</b></div>`;
    const tail = d.isDay ? (d.sunset ? item('fa-moon', 'Sunset', t12(d.sunset)) : '') : (d.sunrise ? item('fa-sun', 'Sunrise', t12(d.sunrise)) : '');
    return item('fa-temperature-half', 'High / Low', d.high !== null && d.low !== null ? `${d.high}° / ${d.low}°` : '–')
      + item('fa-droplet', 'Humidity', d.humidity !== null ? `${d.humidity}%` : '–')
      + item('fa-wind', 'Wind', d.wind !== null ? `${d.wind} km/h` : '–')
      + (tail || item('fa-cloud', 'Clouds', d.cloud !== null ? `${Math.round(d.cloud)}%` : '–'));
  }
  function renderOrb(d) {
    const btn = ref('profileBtn');
    const show = !!d && weather.ident() && weather.isConfigured();
    btn.classList.toggle('wx-ident', show);
    if (show) {
      orb.dataset.kind = d.kind; orb.dataset.day = d.isDay ? '1' : '0'; orb.dataset.sky = `${d.kind}-${d.isDay ? 'd' : 'n'}`;
      btn.setAttribute('aria-label', `Account — ${describe(d)}${d.temp !== null ? `, ${d.temp}°` : ''}`);
    } else btn.setAttribute('aria-label', 'Account');
  }

  /* ───────────── sheets: lists ───────────── */
  function renderWeatherSheet() {
    const cur = weather.providerId();
    ref('wxProviders').innerHTML = weather.providers().map((p) => `
      <div class="wx-prov${p.id === cur ? ' on' : ''}" data-wx="pick-provider" data-id="${p.id}" role="radio" aria-checked="${p.id === cur}" tabindex="0">
        <div class="wx-prov-top"><span class="wx-prov-name">${esc(p.name)}</span><span class="wx-tag">${esc(p.tag)}</span><span class="sort-check"><i class="fa-solid fa-check"></i></span></div>
        <div class="wx-prov-desc">${esc(p.desc)}</div>
        <div class="wx-prov-how"><i class="fa-solid fa-key"></i> No API key · ${esc(p.how)}</div>
      </div>`).join('');
    const places = weather.places();
    ref('wxPlaces').innerHTML = places.length ? places.map((p) => placeRow(p, true)).join('')
      : `<div class="wx-empty">${weather.providerId() ? 'No locations yet — add your first one below.' : 'Choose a weather service above to get started.'}</div>`;
  }
  function placeRow(p, manage) {
    const on = weather.active()?.id === p.id;
    return `<div class="wx-place${on ? ' on' : ''}" data-wx="${manage ? 'set-active' : 'choose-place'}" data-id="${p.id}">
      <div class="wx-pin"><i class="fa-solid fa-location-dot"></i></div>
      <div class="item-body"><div class="item-title">${esc(placeTitle(p))}</div><div class="item-sub">${esc(placeSub(p))}</div></div>
      ${manage ? `<button type="button" class="wx-ibtn" data-wx="edit-place" data-id="${p.id}" aria-label="Edit label"><i class="fa-solid fa-pen"></i></button>
      <button type="button" class="wx-ibtn danger" data-wx="del-place" data-id="${p.id}" aria-label="Remove location"><i class="fa-solid fa-trash-can"></i></button>` : ''}
      <span class="sort-check"><i class="fa-solid fa-check"></i></span></div>`;
  }
  const renderPick = () => { ref('wxPickList').innerHTML = weather.places().map((p) => placeRow(p, false)).join(''); };
  function syncSettings() {
    const prov = weather.provider(), n = weather.places().length, ready = weather.isConfigured();
    ref('wxIdentToggle').checked = weather.ident() && ready;
    ref('wxSvcSub').textContent = ready ? `${prov.name} · ${n} location${n > 1 ? 's' : ''}` : 'Not set up';
    ref('wxSettingsSub').textContent = ready ? `Weather · ${prov.name}` : 'Weather and more';
  }
  function renderAll() { renderCard(); renderWeatherSheet(); renderPick(); syncSettings(); }

  /* ───────────── add / edit location ───────────── */
  let ps = { mode: 'city', results: [], sel: -1, editId: null, busy: false };
  function setMode(mode) {
    ps.mode = mode;
    el.querySelectorAll('[data-wx="mode"]').forEach((b) => { const on = b.dataset.mode === mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    ref('wxCityBox').hidden = mode !== 'city'; ref('wxCoordBox').hidden = mode !== 'coords';
  }
  function openPlaceSheet(editId = null) {
    ps = { mode: 'city', results: [], sel: -1, editId, busy: false };
    const place = editId ? weather.places().find((p) => p.id === editId) : null;
    ref('wxQuery').value = ''; ref('wxCoords').value = ''; ref('wxResults').innerHTML = '';
    ref('wxLabel').value = place ? place.label : '';
    ref('wxFind').hidden = !!editId;
    el.querySelector('[data-sheet="weatherPlace"] .sheet-title').textContent = editId ? 'Edit Label' : 'Add Location';
    ref('wxSave').textContent = editId ? 'Save label' : 'Save location';
    ref('wxQuery').placeholder = weather.providerId() === 'wttr' ? 'Any place name…' : 'Search a city or place…';
    setMode('city');
    sheets.open('weatherPlace');
  }
  function renderResults() {
    const box = ref('wxResults');
    if (!ps.results.length) { box.innerHTML = '<div class="wx-empty">No places found. Try another spelling, or use coordinates.</div>'; return; }
    box.innerHTML = ps.results.map((r, i) => `
      <div class="wx-res${i === ps.sel ? ' on' : ''}" data-wx="pick-result" data-i="${i}" role="option" aria-selected="${i === ps.sel}">
        <div class="wx-pin"><i class="fa-solid fa-location-dot"></i></div>
        <div class="item-body"><div class="item-title">${esc(r.name)}</div><div class="item-sub">${esc([r.region, fmtCoords(r.lat, r.lon)].filter(Boolean).join(' · '))}</div></div>
        <span class="sort-check"><i class="fa-solid fa-check"></i></span></div>`).join('');
  }
  async function doSearch() {
    const prov = weather.provider(), text = ref('wxQuery').value.trim();
    if (!prov) return;
    if (text.length < 2) { toast('Type at least 2 letters', 'warn'); return; }
    if (ps.busy) return;
    ps.busy = true;
    ref('wxResults').innerHTML = '<div class="wx-empty"><i class="fa-solid fa-circle-notch fa-spin"></i> Searching…</div>';
    try {
      ps.results = await prov.search(text);
      ps.sel = ps.results.length === 1 ? 0 : -1;                       // a single answer is pre-selected
      renderResults();
    } catch { ref('wxResults').innerHTML = '<div class="wx-empty">Couldn’t search right now. Check your connection and try again.</div>'; }
    finally { ps.busy = false; }
  }
  function locate() {
    if (!navigator.geolocation) { toast('Location isn’t available on this device', 'warn'); return; }
    toast('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => { ref('wxCoords').value = `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`; setMode('coords'); toast('Location found — save it to continue'); },
      (err) => toast(err.code === 1 ? 'Location permission denied' : 'Couldn’t get your location', 'warn'),
      { timeout: 10000, maximumAge: 300000 });
  }
  function savePlace() {
    const label = ref('wxLabel').value.trim();
    if (ps.editId) { weather.setLabel(ps.editId, label); toast('Label saved'); sheets.open('weather'); return; }
    let place;
    if (ps.mode === 'city') {
      const r = ps.results[ps.sel];
      if (!r) { toast('Search and pick a place first', 'warn'); return; }
      place = { name: r.name, region: r.region, lat: r.lat, lon: r.lon };
    } else {
      const c = parseCoords(ref('wxCoords').value);
      if (!c) { toast('Enter coordinates like 26.1445, 91.7362', 'warn'); return; }
      place = { name: fmtCoords(c.lat, c.lon), region: '', lat: c.lat, lon: c.lon, auto: true };   // wttr.in can later give it a real name
    }
    const { duplicate } = weather.addPlace({ ...place, label });
    toast(duplicate ? 'Already saved — switched to it' : 'Location saved');
    sheets.open('weather');
  }

  /* ───────────── actions ───────────── */
  const actions = {
    'open-services': () => { syncSettings(); sheets.open('services'); },
    'open-weather': () => { renderWeatherSheet(); sheets.open('weather'); },
    'pick-provider': (n) => {
      const id = n.dataset.id, was = weather.providerId();
      weather.setProvider(id); renderWeatherSheet();
      if (!weather.places().length) openPlaceSheet();                  // next step of the flow: where?
      else if (id !== was) toast(`Using ${getProvider(id).name}`);
    },
    'add-place': () => { if (!weather.providerId()) { toast('Choose a weather service first', 'warn'); sheets.open('weather'); return; } openPlaceSheet(); },
    'set-active': (n) => { weather.setActive(n.dataset.id); renderWeatherSheet(); },
    'choose-place': (n) => { weather.setActive(n.dataset.id); sheets.close(); },
    'edit-place': (n) => openPlaceSheet(n.dataset.id),
    'del-place': async (n) => {
      const p = weather.places().find((x) => x.id === n.dataset.id); if (!p) return;
      const ok = await confirmDialog({ title: 'Remove location?', body: `“${placeTitle(p)}” will be removed from Weather.`, okLabel: 'Remove', icon: 'fa-trash-can' });
      if (!ok) return;
      weather.removePlace(p.id);
      if (!weather.isConfigured()) toast('Weather turned off — add a location to bring it back');
    },
    mode: (n) => setMode(n.dataset.mode),
    search: doSearch,
    'pick-result': (n) => { ps.sel = +n.dataset.i; renderResults(); },
    locate,
    'save-place': savePlace,
    pick: () => { renderPick(); sheets.open('weatherPick'); },
    refresh: () => weather.refresh({ force: true }),
    dot: (n) => track.scrollTo({ left: +n.dataset.i * pageStep(), behavior: 'smooth' }),
  };
  el.addEventListener('click', (e) => {
    const n = e.target.closest('[data-wx]');
    if (!n || !el.contains(n)) return;
    const fn = actions[n.dataset.wx];
    if (!fn) return;
    haptics.tap?.();
    fn(n, e);
  });
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (e.target === ref('wxQuery')) { e.preventDefault(); doSearch(); }
    else if (e.target === ref('wxCoords') || e.target === ref('wxLabel')) { e.preventDefault(); savePlace(); }
    else if (e.target.matches?.('.wx-prov')) actions['pick-provider'](e.target);
  });
  ref('wxIdentToggle').addEventListener('change', (e) => {
    if (e.target.checked && !weather.isConfigured()) {
      e.target.checked = false; toast('Set up Weather first', 'warn'); actions['open-weather'](); return;
    }
    weather.setIdent(e.target.checked);
  });

  /* ───────────── swipeable deck: dots follow the scroll position ───────────── */
  const pageStep = () => (track.children[1]?.offsetLeft ?? 0) - track.children[0].offsetLeft || track.clientWidth;
  let dotFrame = 0;
  track.addEventListener('scroll', () => {
    if (dotFrame) return;
    dotFrame = requestAnimationFrame(() => {
      dotFrame = 0;
      const i = Math.round(track.scrollLeft / (pageStep() || 1));
      dots.forEach((d, k) => { d.classList.toggle('on', k === i); d.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    });
  }, { passive: true });

  // Scene animations only run while the weather card is actually on screen (battery friendly).
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => card.classList.toggle('is-live', e.isIntersecting), { threshold: 0.2 }).observe(card);
  else card.classList.add('is-live');

  weather.on(renderAll);
  renderAll();

  return {
    syncSettings,
    onShow() { renderAll(); weather.refresh(); stopAuto?.(); stopAuto = weather.startAuto(); },
    onHide() { stopAuto?.(); stopAuto = null; },
  };
}
