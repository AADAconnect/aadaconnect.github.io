import { back, openLayer, closeLayer } from '../../core/navigation.js';
import { PROVISIONING_URL, PROVISIONING_SSID } from '../../core/config.js';
import { getProvisioning, clearProvisioning } from '../../core/provisioning.js';
import { confirmDialog } from '../../ui/confirm.js';
import { toast } from '../../core/toast.js';
import { trackAuroraStatusBar } from '../../core/aurora.js';

const EYE_OPEN = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
const EYE_OFF = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>';
const REQUEST_TIMEOUT_MS = 10000;

const RESULT_ICONS = {"sending": "<svg viewBox=\"0 0 72 72\" aria-hidden=\"true\"><g class=\"rs-lines\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" opacity=\".45\"><path d=\"M6 44h14\"/><path d=\"M12 54h12\"/><path d=\"M4 34h10\"/></g><g class=\"rs-plane\"><path d=\"M14 34 64 10 46 62 35 43Z\" fill=\"#4DA3FF\"/><path d=\"M35 43 64 10 24 37Z\" fill=\"#2F7DE1\"/><path d=\"M35 43 38 56 46 62 40 46Z\" fill=\"#1F63C2\"/></g></svg>", "success": "<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><path class=\"rs-seal\" d=\"M62.60 32.00 L62.36 33.06 L61.67 34.07 L60.65 35.01 L59.46 35.86 L58.29 36.64 L57.33 37.38 L56.70 38.16 L56.47 39.02 L56.63 40.00 L57.09 41.13 L57.71 42.39 L58.31 43.72 L58.73 45.04 L58.82 46.26 L58.50 47.30 L57.76 48.10 L56.66 48.63 L55.30 48.93 L53.85 49.07 L52.45 49.16 L51.24 49.33 L50.31 49.68 L49.68 50.31 L49.33 51.24 L49.16 52.45 L49.07 53.85 L48.93 55.30 L48.63 56.66 L48.10 57.76 L47.30 58.50 L46.26 58.82 L45.04 58.73 L43.72 58.31 L42.39 57.71 L41.13 57.09 L40.00 56.63 L39.02 56.47 L38.16 56.70 L37.38 57.33 L36.64 58.29 L35.86 59.46 L35.01 60.65 L34.07 61.67 L33.06 62.36 L32.00 62.60 L30.94 62.36 L29.93 61.67 L28.99 60.65 L28.14 59.46 L27.36 58.29 L26.62 57.33 L25.84 56.70 L24.98 56.47 L24.00 56.63 L22.87 57.09 L21.61 57.71 L20.28 58.31 L18.96 58.73 L17.74 58.82 L16.70 58.50 L15.90 57.76 L15.37 56.66 L15.07 55.30 L14.93 53.85 L14.84 52.45 L14.67 51.24 L14.32 50.31 L13.69 49.68 L12.76 49.33 L11.55 49.16 L10.15 49.07 L8.70 48.93 L7.34 48.63 L6.24 48.10 L5.50 47.30 L5.18 46.26 L5.27 45.04 L5.69 43.72 L6.29 42.39 L6.91 41.13 L7.37 40.00 L7.53 39.02 L7.30 38.16 L6.67 37.38 L5.71 36.64 L4.54 35.86 L3.35 35.01 L2.33 34.07 L1.64 33.06 L1.40 32.00 L1.64 30.94 L2.33 29.93 L3.35 28.99 L4.54 28.14 L5.71 27.36 L6.67 26.62 L7.30 25.84 L7.53 24.98 L7.37 24.00 L6.91 22.87 L6.29 21.61 L5.69 20.28 L5.27 18.96 L5.18 17.74 L5.50 16.70 L6.24 15.90 L7.34 15.37 L8.70 15.07 L10.15 14.93 L11.55 14.84 L12.76 14.67 L13.69 14.32 L14.32 13.69 L14.67 12.76 L14.84 11.55 L14.93 10.15 L15.07 8.70 L15.37 7.34 L15.90 6.24 L16.70 5.50 L17.74 5.18 L18.96 5.27 L20.28 5.69 L21.61 6.29 L22.87 6.91 L24.00 7.37 L24.98 7.53 L25.84 7.30 L26.62 6.67 L27.36 5.71 L28.14 4.54 L28.99 3.35 L29.93 2.33 L30.94 1.64 L32.00 1.40 L33.06 1.64 L34.07 2.33 L35.01 3.35 L35.86 4.54 L36.64 5.71 L37.38 6.67 L38.16 7.30 L39.02 7.53 L40.00 7.37 L41.13 6.91 L42.39 6.29 L43.72 5.69 L45.04 5.27 L46.26 5.18 L47.30 5.50 L48.10 6.24 L48.63 7.34 L48.93 8.70 L49.07 10.15 L49.16 11.55 L49.33 12.76 L49.68 13.69 L50.31 14.32 L51.24 14.67 L52.45 14.84 L53.85 14.93 L55.30 15.07 L56.66 15.37 L57.76 15.90 L58.50 16.70 L58.82 17.74 L58.73 18.96 L58.31 20.28 L57.71 21.61 L57.09 22.87 L56.63 24.00 L56.47 24.98 L56.70 25.84 L57.33 26.62 L58.29 27.36 L59.46 28.14 L60.65 28.99 L61.67 29.93 L62.36 30.94 L62.60 32.00Z\"/><path class=\"rs-check\" d=\"M21 33.5l8 8L44 25\" fill=\"none\" stroke-width=\"5.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "error": "<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><defs><linearGradient id=\"rsWarn\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#FFD84A\"/><stop offset=\"1\" stop-color=\"#FF9F0A\"/></linearGradient></defs><path d=\"M32 6c2.3 0 4.2 1.2 5.4 3.3l20.6 37c2.3 4-.6 8.9-5.3 8.9H11.3C6.6 55.2 3.7 50.3 6 46.3l20.6-37C27.8 7.2 29.7 6 32 6Z\" fill=\"url(#rsWarn)\"/><path d=\"M32 22v15\" stroke=\"#4A3200\" stroke-width=\"5\" stroke-linecap=\"round\"/><circle cx=\"32\" cy=\"45.5\" r=\"3.1\" fill=\"#4A3200\"/></svg>"};

const TEMPLATE = `
<div class="app au au-compact">
  <div class="header">
    <div class="header-left">
      <div class="sub-greeting">AADAconnect</div>
      <div class="page-title">WiFi<br><strong>Setup</strong></div>
    </div>
    <button type="button" class="back-btn" data-ref="back" aria-label="Cancel setup"><i class="fa-solid fa-chevron-left"></i></button>
  </div>

  <div class="section-label">Your Device</div>
  <div class="content">
    <div class="device-tile">
      <div class="device-tile-left">
        <div class="device-tile-icon"><i class="fa-solid fa-microchip"></i></div>
        <div>
          <div class="device-tile-label">Device ID</div>
          <div class="device-tile-code" data-ref="deviceCode">Loading…</div>
        </div>
      </div>
      <i class="fa-solid fa-circle-check" style="color:var(--online);font-size:1.1rem;opacity:0.8;"></i>
    </div>
  </div>

  <div class="section-label">Setup Instructions</div>
  <div class="content">
    <div class="info-card">
      <div class="info-card-title"><i class="fa-solid fa-circle-info"></i> Follow these steps</div>
      <div class="steps">
        <div class="step"><div class="step-num">1</div><div class="step-text">Connect your phone to the WiFi network: <strong>${PROVISIONING_SSID}</strong></div></div>
        <div class="step"><div class="step-num">2</div><div class="step-text">Enter your home WiFi credentials in the form below</div></div>
        <div class="step"><div class="step-num">3</div><div class="step-text">Tap <strong>Configure Device</strong> to send settings to the device</div></div>
        <div class="step"><div class="step-num">4</div><div class="step-text">Wait for the device to connect — it will appear in your dashboard</div></div>
      </div>
    </div>
  </div>

  <div class="section-label">WiFi Credentials</div>
  <div class="content">
    <div class="form-card">
      <form data-ref="form" novalidate>
        <div class="form-group">
          <label class="field-label" for="wifi-ssid">Network Name (SSID)</label>
          <div class="input-wrapper">
            <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>
            <input type="text" id="wifi-ssid" placeholder="Your WiFi network name" autocomplete="off" autocapitalize="off" spellcheck="false" required>
          </div>
        </div>
        <div class="form-divider"></div>
        <div class="form-group">
          <label class="field-label" for="wifi-password">WiFi Password</label>
          <div class="input-wrapper">
            <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            <input type="password" id="wifi-password" class="has-toggle" placeholder="Your WiFi password" autocomplete="off" required>
            <svg class="password-toggle" data-ref="toggle" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" role="button" aria-label="Show password">${EYE_OPEN}</svg>
          </div>
        </div>
        <div class="btn-row">
          <button type="button" class="btn-secondary" data-ref="cancel">Cancel</button>
          <button type="submit" class="btn-primary" data-ref="submit"><i class="fa-solid fa-paper-plane" style="margin-right:6px;font-size:0.8rem;"></i>Configure Device</button>
        </div>
      </form>
      <div class="status-msg" data-ref="status" role="status"></div>
    </div>
  </div>
</div>

<div class="bottom-nav-wrap">
  <nav class="bottom-nav">
    <button type="button" class="nav-item active clickable" data-ref="home">
      <div class="nav-icon"><svg viewBox="0 0 24 24"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg></div><span>Home</span>
    </button>
    <div class="nav-item"><div class="nav-icon"><svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg></div><span>Search</span></div>
    <div class="nav-item nav-add"><div class="nav-icon"><svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg></div><span>Add</span></div>
    <div class="nav-item"><div class="nav-icon"><i class="fa-solid fa-door-open" style="font-size:20px;"></i></div><span>Rooms</span></div>
    <div class="nav-item"><div class="nav-icon"><svg viewBox="0 0 24 24"><path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/></svg></div><span>More</span></div>
  </nav>
</div>
<div class="rs-scrim" data-ref="rsScrim"></div>
<div class="rs-sheet" data-ref="rsSheet" role="alertdialog" aria-modal="true" aria-labelledby="rsTitle" aria-describedby="rsMsg">
  <div class="rs-handle"></div>
  <div class="rs-icon" data-ref="rsIcon"></div>
  <h2 class="rs-title" id="rsTitle" data-ref="rsTitle"></h2>
  <p class="rs-msg" id="rsMsg" data-ref="rsMsg"></p>
  <div class="rs-actions" data-ref="rsActions"></div>
</div>`;

export function createWifiView() {
  const el = document.createElement('div');
  el.className = 'view v-wifi';
  el.dataset.level = '1';
  el.innerHTML = TEMPLATE;

  const ref = (n) => el.querySelector(`[data-ref="${n}"]`);
  const ssidInput = el.querySelector('#wifi-ssid');
  const passInput = el.querySelector('#wifi-password');
  let leaveTimer = null;
  let inFlight = null;

  const status = (message, type) => {
    const s = ref('status');
    s.textContent = message;
    s.className = 'status-msg ' + (type || '');
  };

  /* ── Result sheet: sending → success / error (bottom sheet over a dimmed page) ── */
  const sheetEl = ref('rsSheet'), scrim = ref('rsScrim');
  function showResult(state, { title, msg }) {
    sheetEl.dataset.state = state;
    ref('rsIcon').innerHTML = RESULT_ICONS[state];
    ref('rsTitle').textContent = title;
    ref('rsMsg').textContent = msg;
    ref('rsActions').innerHTML = state === 'sending'
      ? '<button type="button" class="rs-btn primary" disabled><span class="rs-spin"></span>Configuring…</button>'
      : state === 'success'
        ? '<button type="button" class="rs-btn primary" data-rs="done">Done</button>'
        : '<button type="button" class="rs-btn secondary" data-rs="close">Close</button><button type="button" class="rs-btn primary" data-rs="retry">Try again</button>';
    sheetEl.classList.add('show'); scrim.classList.add('show');
    ref('rsActions').querySelector('button:not([disabled]):last-child')?.focus({ preventScroll: true });
  }
  const hideResult = () => { sheetEl.classList.remove('show'); scrim.classList.remove('show'); };
  sheetEl.addEventListener('click', (e) => {
    const act = e.target.closest('[data-rs]')?.dataset.rs;
    if (act === 'done') { hideResult(); disarmGuard().then(() => back('/home')); }
    else if (act === 'close') hideResult();
    else if (act === 'retry') { hideResult(); ref('form').requestSubmit(); }
  });
  scrim.addEventListener('click', () => { if (sheetEl.dataset.state === 'error') hideResult(); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheetEl.dataset.state === 'error') hideResult(); });

  /* ── The phone's Back button / gesture asks "Cancel Setup?" instead of silently leaving ──
     A navigation "layer" makes the system Back dismiss *it* first. The popstate flag (set in the capture phase,
     i.e. before the router reacts) tells a real Back press apart from programmatic closes — another dialog swapping
     in, navigate(), logout — which must not trigger the prompt. */
  let armed = false, quiet = false, popping = false;
  window.addEventListener('popstate', () => { popping = true; setTimeout(() => { popping = false; }, 0); }, true);
  function armGuard() {
    if (armed) return;
    armed = true;
    openLayer(() => {
      armed = false;
      if (quiet || !popping) return;
      leave('Cancel Setup?', 'Are you sure? Device setup will be cancelled.');
    });
  }
  /** Remove the guard through history (used once setup is finished, so Back / Done leave normally). */
  async function disarmGuard() {
    if (!armed) return;
    quiet = true;
    try { await closeLayer(); } finally { quiet = false; armed = false; }
  }

  async function leave(title, body) {
    if (await confirmDialog({ title, body, okLabel: 'Leave', cancelLabel: 'Stay', icon: 'fa-triangle-exclamation' })) {
      clearProvisioning();
      back('/home');
    } else armGuard();                       // staying: put the Back guard back in place
  }
  ref('back').addEventListener('click', () => leave('Cancel Setup?', 'Are you sure? Device setup will be cancelled.'));
  ref('cancel').addEventListener('click', () => leave('Cancel Setup?', 'Are you sure? Device setup will be cancelled.'));
  ref('home').addEventListener('click', () => leave('Return to Dashboard?', 'Device setup will be cancelled and your progress will be lost.'));

  ref('toggle').addEventListener('click', (e) => {
    const show = passInput.type === 'password';
    passInput.type = show ? 'text' : 'password';
    e.currentTarget.innerHTML = show ? EYE_OFF : EYE_OPEN;
  });

  ref('form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const prov = getProvisioning();
    if (!prov) { toast('No device to configure', 'warn'); back('/home'); return; }
    const ssid = ssidInput.value.trim();
    const pass = passInput.value;
    if (!ssid || !pass) { status('Please fill in all fields', 'error'); return; }

    const submit = ref('submit');
    submit.disabled = true;
    status('', '');
    showResult('sending', { title: 'Configuring your device', msg: 'Sending your WiFi details to the device. Keep this screen open.' });

    const controller = new AbortController();
    inFlight = controller;
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);   // a dead AP must not hang the UI forever
    try {
      const response = await fetch(PROVISIONING_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ssid, pass, hashed_email: prov.hashed_email, hashed_password: prov.hashed_password, device_id: prov.device_id }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Device rejected configuration');
      await response.text();
      showResult('success', { title: 'Device configured', msg: 'Your device is now connecting to your network. It will appear on your dashboard in a moment.' });
      clearProvisioning();
      disarmGuard();                       // finished: the system Back must not ask to cancel any more
    } catch (err) {
      console.warn('[provisioning]', err);
      const timedOut = err?.name === 'AbortError';
      // An https:// page cannot call the device's plain-http address — the browser blocks it before it leaves the phone.
      const mixedContent = !timedOut && err instanceof TypeError && location.protocol === 'https:';
      showResult('error', { title: timedOut ? 'The device didn’t answer' : 'There is a problem', msg: timedOut
        ? `The device did not answer. Make sure your phone is connected to the ${PROVISIONING_SSID} WiFi, then try again.`
        : mixedContent
          ? `Could not reach the device. Make sure you are connected to the ${PROVISIONING_SSID} WiFi. If you are, your browser may be blocking this secure page from talking to the plug — allow “Insecure content” for this site in the browser's site settings and try again.`
          : `Could not reach the device. Make sure you are connected to the ${PROVISIONING_SSID} WiFi.` });
      submit.disabled = false;
    } finally {
      clearTimeout(timeout);
      inFlight = null;
    }
  });

  const bar = trackAuroraStatusBar(el.querySelector('.app'));   // OS status bar follows the backdrop while scrolling

  return {
    el, level: 1,
    onShow() {
      bar.start();
      const prov = getProvisioning();
      if (!prov) { toast('No device to configure', 'warn'); queueMicrotask(() => back('/home')); return; }
      ref('deviceCode').textContent = prov.device_id;
      ref('submit').disabled = false;
      status('', '');
      hideResult();
      armGuard();                          // phone Back / gesture → "Cancel Setup?"
    },
    onHide() {
      bar.stop();
      hideResult();
      clearTimeout(leaveTimer);
      inFlight?.abort();
      ssidInput.value = ''; passInput.value = ''; passInput.type = 'password';
    },
  };
}
