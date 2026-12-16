/**
 * Free weather providers — no account, no API key, callable straight from the browser (CORS-enabled).
 * Every vendor answers differently, so each adapter converts its payload into ONE shape the UI understands:
 *
 *   { kind, level, isDay, temp, feels, humidity, wind, cloud, precip, high, low, sunrise, sunset, placeName }
 *     kind  : 'clear' | 'partly' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm'
 *     level : 0..3 precipitation intensity (rain / snow / storm)
 *     units : °C, km/h, mm, %
 *
 *   search(query) → [{ name, region, lat, lon }]   — turns what the user typed into coordinates
 *   fetch({lat, lon}) → the shape above
 *
 * Places are always stored as coordinates, so switching provider never loses the user's saved locations.
 */
const TIMEOUT_MS = 10000;

async function getJSON(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally { clearTimeout(timer); }
}
const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(+v) ? null : +v);
const rnd = (v) => (v === null || v === undefined ? null : Math.round(v));
/** "05:43 AM" / "17:02" → minutes since midnight */
function clock(text) {
  const m = /(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(text || '');
  if (!m) return null;
  let h = +m[1];
  if (m[3]) h = (h % 12) + (/pm/i.test(m[3]) ? 12 : 0);
  return h * 60 + +m[2];
}

/* ───────────── Open-Meteo ───────────── */
function wmo(c) {                     // WMO weather interpretation codes
  if (c === 0 || c === 1) return ['clear', 0];
  if (c === 2) return ['partly', 0];
  if (c === 3) return ['cloudy', 0];
  if (c === 45 || c === 48) return ['fog', 0];
  if (c >= 51 && c <= 57) return ['rain', 1];
  if (c === 61 || c === 80) return ['rain', 1];
  if (c === 63 || c === 81) return ['rain', 2];
  if ([65, 66, 67, 82].includes(c)) return ['rain', 3];
  if (c === 71 || c === 85) return ['snow', 1];
  if (c === 73) return ['snow', 2];
  if ((c >= 75 && c <= 77) || c === 86) return ['snow', 3];
  if (c >= 95) return ['storm', 3];
  return ['cloudy', 0];
}
async function openMeteoSearch(q) {
  const j = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`);
  return (j.results || []).map((r) => ({
    name: r.name, region: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude,
  }));
}
const openMeteo = {
  id: 'open-meteo', name: 'Open-Meteo', tag: 'Best reliability',
  desc: 'Open data from national weather models. Fast, accurate and stable — the best all-round choice.',
  how: 'Search a city or enter coordinates',
  search: openMeteoSearch,
  async fetch({ lat, lon }) {
    const j = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
      + '&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m'
      + '&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto&forecast_days=1');
    const c = j.current, d = j.daily || {};
    if (!c) throw new Error('No data');
    const [kind, level] = wmo(c.weather_code);
    return {
      kind, level, isDay: c.is_day === 1, temp: rnd(c.temperature_2m), feels: rnd(c.apparent_temperature),
      humidity: rnd(c.relative_humidity_2m), wind: rnd(c.wind_speed_10m), cloud: num(c.cloud_cover), precip: num(c.precipitation),
      high: rnd(d.temperature_2m_max?.[0]), low: rnd(d.temperature_2m_min?.[0]),
      sunrise: d.sunrise?.[0]?.slice(11) ?? null, sunset: d.sunset?.[0]?.slice(11) ?? null, placeName: null,
    };
  },
};

/* ───────────── wttr.in ───────────── */
const WWO = {                          // World Weather Online codes used by wttr.in
  storm: [200, 386, 389, 392, 395],
  snow: [179, 182, 185, 227, 230, 281, 284, 311, 314, 317, 320, 323, 326, 329, 332, 335, 338, 350, 368, 371, 374, 377],
  fog: [143, 248, 260],
  rain: [176, 263, 266, 293, 296, 299, 302, 305, 308, 353, 356, 359, 362, 365],
};
function wwo(code) {
  const c = +code;
  if (c === 113) return ['clear', 0];
  if (c === 116) return ['partly', 0];
  if (c === 119 || c === 122) return ['cloudy', 0];
  if (WWO.storm.includes(c)) return ['storm', 3];
  if (WWO.snow.includes(c)) return ['snow', [227, 230, 338, 335, 371, 395].includes(c) ? 3 : [179, 323, 326, 368].includes(c) ? 1 : 2];
  if (WWO.fog.includes(c)) return ['fog', 0];
  if (WWO.rain.includes(c)) return ['rain', [176, 263, 266, 293, 296, 353].includes(c) ? 1 : [299, 302, 356].includes(c) ? 2 : 3];
  return ['cloudy', 0];
}
const wttrJSON = (query) => getJSON(`https://wttr.in/${encodeURIComponent(query)}?format=j1`);
function wttrPlace(j) {
  const a = j?.nearest_area?.[0];
  if (!a) return null;
  return {
    name: a.areaName?.[0]?.value || '', region: [a.region?.[0]?.value, a.country?.[0]?.value].filter(Boolean).join(', '),
    lat: +a.latitude, lon: +a.longitude,
  };
}
const wttr = {
  id: 'wttr', name: 'wttr.in', tag: 'Simple & free',
  desc: 'A community text-weather service. Understands almost any place name — but it can be slower and less dependable.',
  how: 'Type any place name or enter coordinates',
  async search(q) { const p = wttrPlace(await wttrJSON(q)); return p && p.name && Number.isFinite(p.lat) ? [p] : []; },
  async fetch({ lat, lon }) {
    const j = await wttrJSON(`${lat},${lon}`);
    const c = j.current_condition?.[0];
    if (!c) throw new Error('No data');
    const day = j.weather?.[0] || {}, astro = day.astronomy?.[0] || {};
    const now = clock((c.localObsDateTime || '').split(' ').slice(1).join(' '));
    const rise = clock(astro.sunrise), set = clock(astro.sunset);
    const isDay = now !== null && rise !== null && set !== null ? now >= rise && now < set : true;
    const [kind, level] = wwo(c.weatherCode);
    return {
      kind, level, isDay, temp: rnd(num(c.temp_C)), feels: rnd(num(c.FeelsLikeC)), humidity: rnd(num(c.humidity)),
      wind: rnd(num(c.windspeedKmph)), cloud: num(c.cloudcover), precip: num(c.precipMM),
      high: rnd(num(day.maxtempC)), low: rnd(num(day.mintempC)),
      sunrise: rise !== null ? `${String(Math.floor(rise / 60)).padStart(2, '0')}:${String(rise % 60).padStart(2, '0')}` : null,
      sunset: set !== null ? `${String(Math.floor(set / 60)).padStart(2, '0')}:${String(set % 60).padStart(2, '0')}` : null,
      placeName: wttrPlace(j)?.name || null,
    };
  },
};

/* ───────────── MET Norway (api.met.no) ───────────── */
function metSymbol(code) {
  const base = code.replace(/_(day|night|polartwilight)$/, '');
  const isDay = /_night$/.test(code) ? false : /_(day|polartwilight)$/.test(code) ? true : null;   // null → derive from sun position
  const lvl = /^light/.test(base) ? 1 : /^heavy/.test(base) ? 3 : 2;
  if (/thunder/.test(base)) return ['storm', 3, isDay];
  if (/snow|sleet/.test(base)) return ['snow', lvl, isDay];
  if (/rain|drizzle/.test(base)) return ['rain', lvl, isDay];
  if (base === 'fog') return ['fog', 0, isDay];
  if (base === 'clearsky' || base === 'fair') return ['clear', 0, isDay];
  if (base === 'partlycloudy') return ['partly', 0, isDay];
  return ['cloudy', 0, isDay];
}
const metNo = {
  id: 'met-no', name: 'MET Norway', tag: 'Precise forecasts',
  desc: 'The Norwegian Meteorological Institute’s public forecast. Very precise, works from exact coordinates.',
  how: 'Coordinates (city search is done by Open-Meteo)',
  search: openMeteoSearch,
  async fetch({ lat, lon }) {
    const j = await getJSON(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${(+lat).toFixed(4)}&lon=${(+lon).toFixed(4)}`);
    const ts = j.properties?.timeseries;
    if (!ts?.length) throw new Error('No data');
    const now = ts[0], d = now.data.instant.details;
    const symbol = now.data.next_1_hours?.summary?.symbol_code || now.data.next_6_hours?.summary?.symbol_code || 'cloudy';
    let [kind, level, isDay] = metSymbol(symbol);
    if (isDay === null) { const h = (((new Date(now.time).getUTCHours() + lon / 15) % 24) + 24) % 24; isDay = h >= 6 && h < 18; }
    const temps = ts.slice(0, 24).map((t) => t.data.instant.details.air_temperature).filter((v) => v !== undefined);
    return {
      kind, level, isDay, temp: rnd(d.air_temperature), feels: null, humidity: rnd(d.relative_humidity),
      wind: rnd(d.wind_speed * 3.6), cloud: num(d.cloud_area_fraction), precip: num(now.data.next_1_hours?.details?.precipitation_amount),
      high: temps.length ? Math.round(Math.max(...temps)) : null, low: temps.length ? Math.round(Math.min(...temps)) : null,
      sunrise: null, sunset: null, placeName: null,
    };
  },
};

export const PROVIDERS = [openMeteo, wttr, metNo];
export const getProvider = (id) => PROVIDERS.find((p) => p.id === id) || null;
