import { chromium, devices } from 'playwright';
import { readFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8123/';
const FAKE = readFileSync(new URL('./fake-mqtt.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const ok = (c, n, x = '') => { c ? pass++ : fail++; console.log(`${c ? '  ✔' : '  ✘ FAIL'} ${n}${!c && x ? ' → ' + x : ''}`); };
const step = (t) => console.log(`\n▶ ${t}`);

const browser = await chromium.launch();
async function session(opts) {
  const ctx = await browser.newContext({ ...opts, serviceWorkers: 'block' });
  await ctx.route('**/vendor/mqtt/mqtt.min.js', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
  await ctx.addInitScript(() => {
    if (location.hash === '' || location.hash === '#/welcome') {
      localStorage.setItem('aada_rooms', JSON.stringify([{ id: 'room_1', name: 'Living Room', emoji: '🛋️' }, { id: 'room_2', name: 'Bedroom', emoji: '🛏️' }]));
      localStorage.setItem('aada_device_rooms', JSON.stringify({ 'AADA-TEST0001': 'room_1' }));
    }
  });
  const page = await ctx.newPage();
  page.errors = []; page.on('pageerror', e => page.errors.push(e.message));
  return { ctx, page };
}
async function login(page) {
  await page.goto(BASE); await page.waitForSelector('.v-landing.is-active');
  await page.click('.v-landing [data-ref="cta"]'); await page.waitForSelector('.v-login.is-active');
  await page.fill('#login-email', 'r@x.io'); await page.fill('#login-password', 'pw');
  await page.click('.v-login [data-ref="submit"]');
  await page.waitForFunction(() => location.hash === '#/home', null, { timeout: 8000 }); await page.waitForTimeout(1300);
}
const disp = (page, sel) => page.evaluate((s) => getComputedStyle(document.querySelector(s)).display, sel);

step('No sideways overflow + correct navigation chrome at every screen size');
for (const [w, h] of [[360, 740], [412, 915], [768, 1024], [1024, 768], [1280, 800], [1920, 1080]]) {
  const { ctx, page } = await session({ viewport: { width: w, height: h } });
  await login(page);
  const m = await page.evaluate(() => {
    const s = document.querySelector('.v-dashboard [data-ref="screen"]'); const nav = document.querySelector('.v-dashboard .bottom-nav').getBoundingClientRect();
    return { over: s.scrollWidth - s.clientWidth, docOver: document.documentElement.scrollWidth - innerWidth, navLeft: nav.left, navRight: nav.right, navBottom: nav.bottom, navTop: nav.top };
  });
  ok(m.over <= 1 && m.docOver <= 0, `${w}×${h}: no horizontal overflow`, JSON.stringify(m));
  if (w >= 1024) ok(m.navLeft === 0 && m.navTop <= 1 && m.navBottom >= h - 1, `${w}×${h}: navigation is a full-height sidebar`);
  else ok(m.navBottom <= h && m.navLeft >= 0 && m.navRight <= w, `${w}×${h}: bottom navigation sits inside the screen`);
  ok(await page.evaluate(() => document.querySelector('.v-dashboard .overview').getBoundingClientRect().height) > 150, `${w}×${h}: overview card renders at full height`);
  await ctx.close();
}

step('Overview shows live numbers');
{
  const { ctx, page } = await session({ ...devices['Pixel 7'] }); await login(page);
  const v = await page.evaluate(() => ['statOn', 'statOnline', 'statRooms', 'ovOnline'].map(r => document.querySelector(`.v-dashboard [data-ref="${r}"]`).textContent));
  ok(v[1] === '1' && v[2] === '2' && v[3] === '1', 'online=1, rooms=2, ring shows 1', JSON.stringify(v));
  const flat = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.v-dashboard .overview')); return { shadow: s.boxShadow, img: s.backgroundImage, live: !!document.querySelector('.v-dashboard .ov-live') }; });
  ok(flat.shadow === 'none' && flat.img === 'none' && !flat.live, 'status card is flat: no shadow, no gradient, no "Live" capsule', JSON.stringify(flat));
  ok(/online/.test(await page.locator('.v-dashboard [data-ref="ovSub"]').innerText()), 'summary sentence present');
  ok(await page.locator('.v-dashboard .room-tile').count() === 3, 'rooms strip: 2 rooms + "New room"');
  await page.click('.v-dashboard .room-tile[data-room-id="room_1"]');
  await page.waitForFunction(() => location.hash === '#/rooms/room_1'); ok(true, 'room tile opens the room route');
  await page.goBack(); await page.waitForFunction(() => location.hash === '#/home');

  step('"All off" switches every powered-on online device off');
  await page.click('.v-dashboard [data-ref="deviceGrid"] [data-device-id="AADA-TEST0001"] .d-name'); await page.waitForFunction(() => location.hash.startsWith('#/device/')); await page.waitForTimeout(500);
  await page.click('.v-control [data-ref="powerSwitch"]'); await page.waitForTimeout(700);
  await page.click('.v-control [data-action="back"]'); await page.waitForFunction(() => location.hash === '#/home'); await page.waitForTimeout(500);
  ok(await page.locator('.v-dashboard [data-ref="statOn"]').innerText() === '1', 'Powered on = 1 after switching a device on');
  await page.click('.v-dashboard [data-action="all-off"]'); await page.waitForSelector('.confirm-overlay.visible');
  await page.click('.confirm-ok'); await page.waitForTimeout(700);
  const offs = await page.evaluate(() => window.__mqtt.published.filter(p => p[0].endsWith('/control') && p[1] === '0').length);
  ok(offs === 1, 'one OFF command published', String(offs));
  await page.waitForTimeout(500);
  ok(await page.locator('.v-dashboard [data-ref="statOn"]').innerText() === '0', 'Powered on counter returns to 0');

  step('Pull-to-refresh (real touch events)');
  const cdp = await ctx.newCDPSession(page);
  const polls = () => page.evaluate(() => window.__mqtt.published.filter(p => p[1] === 'check_status').length);
  await page.evaluate(() => { document.querySelector('.v-dashboard [data-ref="screen"]').scrollTop = 0; });
  const before = await polls();
  const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 200, y }] });
  await touch('touchStart', 250); for (let y = 250; y <= 520; y += 30) { await touch('touchMove', y); await page.waitForTimeout(16); }
  ok(await page.evaluate(() => document.querySelector('.v-dashboard .ptr').classList.contains('is-ready')), 'indicator becomes "ready" past the threshold');
  await touch('touchEnd'); await page.waitForTimeout(400);
  ok((await polls()) > before, 'releasing re-polls all devices');
  await page.waitForTimeout(1400);
  ok(await page.evaluate(() => document.querySelector('.v-dashboard [data-ref="screen"]').style.transform === ''), 'content springs back');
  const mid = await polls();
  await touch('touchStart', 250); for (let y = 250; y <= 290; y += 10) { await touch('touchMove', y); } await touch('touchEnd'); await page.waitForTimeout(500);
  ok((await polls()) === mid, 'a short pull does nothing');
  ok(page.errors.length === 0, 'no page errors', page.errors.join('|'));
  await ctx.close();
}

step('Laptop: controller is a full page — device on the left, controls on the right');
{
  const { ctx, page } = await session({ viewport: { width: 1280, height: 800 } }); await login(page);
  await page.click('.v-dashboard [data-ref="deviceGrid"] [data-device-id="AADA-TEST0001"] .d-name');
  await page.waitForFunction(() => location.hash.startsWith('#/device/')); await page.waitForTimeout(700);
  ok(await disp(page, '.v-dashboard') === 'none', 'dashboard is not shown behind the controller (separate page)');
  const g = await page.evaluate(() => {
    const r = (s) => document.querySelector(s).getBoundingClientRect(); const hero = r('.v-control .hero-section'), panel = r('.v-control .bottom-section'), img = r('.v-control .hero-image');
    return { heroRight: hero.right, panelLeft: panel.left, panelRight: panel.right, panelW: panel.width, imgW: img.width, imgH: img.height, overflowX: document.documentElement.scrollWidth - innerWidth };
  });
  ok(g.heroRight <= g.panelLeft + 1, 'hero (left) and controls (right) sit side by side', JSON.stringify(g));
  ok(g.imgW >= 380 && g.imgH >= 380, 'device image is large', `${g.imgW}×${g.imgH}`);
  ok(g.panelW >= 400 && g.panelRight <= 1280 && g.overflowX <= 0, 'control panel fits the window');
  await page.click('.v-control [data-ref="powerSwitch"]'); await page.waitForTimeout(700);
  ok(/Device is ON/.test(await page.locator('.v-control [data-ref="statusMsg"]').innerText()), 'power control works on the laptop page');
  await page.keyboard.press('Escape'); await page.waitForFunction(() => location.hash === '#/home'); await page.waitForTimeout(500);
  ok(await disp(page, '.v-control') === 'none' && await disp(page, '.v-dashboard') !== 'none', 'Esc returns to the dashboard');
  await page.click('.v-dashboard [data-ref="deviceGrid"] [data-device-id="AADA-TEST0001"] .d-name'); await page.waitForFunction(() => location.hash.startsWith('#/device/')); await page.waitForTimeout(500);
  await page.click('.v-control [data-action="timer-open"]'); await page.waitForTimeout(500);
  const c = await page.evaluate(() => { const r = document.querySelector('.v-control [data-sheet="timer"]').getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 }; });
  ok(Math.abs(c.cx - 640) <= 2 && Math.abs(c.cy - 400) <= 2, 'controller sheets are centred dialogs on the laptop', JSON.stringify(c));
  await page.keyboard.press('Escape'); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await page.waitForFunction(() => location.hash === '#/home');
  await page.evaluate(() => { location.hash = '#/device/AADA-TEST0001'; }); await page.waitForTimeout(500); await page.reload(); await page.waitForSelector('.v-control.is-active', { timeout: 8000 });
  ok(true, 'reloading on a device link works');
  await page.keyboard.press('Escape'); await page.waitForFunction(() => location.hash === '#/home');
  ok(page.errors.length === 0, 'no page errors', page.errors.join('|'));
  await ctx.close();
}

step('Laptop: room page image is full-bleed (no black borders)');
{
  const { ctx, page } = await session({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
  await ctx.addInitScript(() => { if (!localStorage.getItem('aada_rooms_seeded')) { localStorage.setItem('aada_rooms_seeded', '1'); localStorage.setItem('appTheme', 'light'); localStorage.setItem('aada_rooms', JSON.stringify([{ id: 'room_2', name: 'Bedroom', emoji: '🛏️', preset: 'bedroom' }])); } });
  await login(page);
  await page.evaluate(() => { location.hash = '#/rooms/room_2'; }); await page.waitForTimeout(900);
  const h = await page.evaluate(() => { const r = document.querySelector('.v-dashboard .header').getBoundingClientRect(); const sc = document.querySelector('.v-dashboard [data-ref="screen"]').getBoundingClientRect(); return { left: r.left, right: r.right, height: r.height, screenLeft: sc.left, screenRight: sc.right, img: getComputedStyle(document.querySelector('.v-dashboard .header')).backgroundImage !== 'none' }; });
  ok(h.img, 'room image is applied');
  ok(Math.abs(h.left - h.screenLeft) <= 1 && Math.abs(h.right - h.screenRight) <= 1, 'image spans the full width of the content area', JSON.stringify(h));
  ok(h.height <= 430 && h.height >= 280, 'image height is capped to a sensible banner', String(h.height));
  ok(await page.evaluate(() => getComputedStyle(document.querySelector('.v-dashboard [data-ref="dateLine"]')).display) === 'none', 'date line is not drawn over the photo');
  await ctx.close();
}

{
  const { ctx, page } = await session({ viewport: { width: 1280, height: 800 } }); await login(page);
  step('Laptop: settings open as a centred dialog; Esc closes it');
  await page.click('.v-dashboard [data-action="nav-more"]'); await page.waitForSelector('.v-dashboard [data-sheet="settings"].show'); await page.waitForTimeout(450);
  const c = await page.evaluate(() => { const r = document.querySelector('.v-dashboard [data-sheet="settings"]').getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width }; });
  ok(Math.abs(c.cx - 640) <= 2 && Math.abs(c.cy - 400) <= 2 && c.w <= 570, 'dialog centred in the window', JSON.stringify(c));
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  ok(await page.locator('.v-dashboard [data-sheet="settings"].show').count() === 0, 'Esc closes the dialog');
  await page.click('.v-dashboard [data-action="nav-rooms"]'); await page.waitForFunction(() => location.hash === '#/rooms'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => getComputedStyle(document.querySelector('.v-dashboard [data-ref="roomsList"]')).display) === 'grid', 'rooms page uses a multi-column grid');
  ok(await page.evaluate(() => !document.querySelector('.v-dashboard [data-action="nav-add"]').classList.contains('nav-disabled')), '"Add" stays available on every page');
  ok(page.errors.length === 0, 'no page errors', page.errors.join('|'));
  await ctx.close();
}

step('Laptop: device grid reflows with the window width');
{
  const { ctx, page } = await session({ viewport: { width: 1280, height: 800 } }); await login(page);
  const cols = () => page.evaluate(() => getComputedStyle(document.querySelector('.v-dashboard [data-ref="deviceGrid"]')).gridTemplateColumns.split(' ').length);
  const wide = await cols(); await page.setViewportSize({ width: 1060, height: 800 }); await page.waitForTimeout(300); const narrow = await cols();
  ok(wide >= narrow && wide >= 3, `columns adapt (${wide} → ${narrow})`);
  await page.setViewportSize({ width: 420, height: 800 }); await page.waitForTimeout(500);
  ok(await page.evaluate(() => getComputedStyle(document.querySelector('.v-dashboard .bottom-nav')).position) === 'fixed', 'shrinking to phone width restores the bottom navigation');
  await ctx.close();
}

step('Background Blur setting');
{
  const { ctx, page } = await session({ ...devices['Pixel 7'] }); await login(page);
  await page.click('.v-dashboard [data-action="nav-more"]'); await page.waitForSelector('.v-dashboard [data-sheet="settings"].show'); await page.waitForTimeout(400);
  const state = () => page.evaluate(() => ({ attr: document.documentElement.dataset.blur, filter: getComputedStyle(document.querySelector('.v-dashboard .overlay')).backdropFilter, bg: getComputedStyle(document.querySelector('.v-dashboard .overlay')).backgroundColor }));
  const toggle = page.locator('.v-dashboard label.toggle:has([data-ref="blurToggle"])'); await toggle.scrollIntoViewIfNeeded();
  const on = await page.evaluate(() => document.querySelector('.v-dashboard [data-ref="blurToggle"]').checked);
  if (!on) await toggle.click(); await page.waitForTimeout(200);
  let s = await state(); ok(s.attr === 'on' && /blur/.test(s.filter), 'ON: scrim blurs the background', JSON.stringify(s));
  const alphaOn = parseFloat((s.bg.match(/[\d.]+\)$/) || ['1'])[0]);
  await toggle.click(); await page.waitForTimeout(200);
  s = await state(); ok(s.attr === 'off' && s.filter === 'none', 'OFF: plain dimming, no blur', JSON.stringify(s));
  const alphaOff = parseFloat((s.bg.match(/[\d.]+\)$/) || ['0'])[0]);
  ok(alphaOff > alphaOn, 'dimming is stronger when blur is off', `${alphaOn} → ${alphaOff}`);
  ok(await page.evaluate(() => localStorage.getItem('blurEffect')) === 'off', 'choice is saved');
  await page.reload(); await page.waitForSelector('.v-dashboard.is-active'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => document.documentElement.dataset.blur) === 'off', 'choice survives a reload');
  await ctx.close();
}

console.log(`\n${pass} passed, ${fail} failed`);
await browser.close(); process.exit(fail ? 1 : 0);
