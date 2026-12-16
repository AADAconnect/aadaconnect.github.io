/**
 * Haptic intensity dial — a rotary "wheel" seen from the side: a fixed needle in the middle and an arc of ticks that
 * slides under it as you swipe. Colours come from the app theme: ticks fade from the text colour into the app's blue
 * (values below) and brand orange (values above), so the dial blends with whichever theme/sheet it sits in.
 *
 * Why a canvas: each tick's colour/fade depends on where it is relative to the needle, and that changes every frame.
 * Re-colouring ~100 DOM nodes per frame would repaint constantly; one canvas redraw (~40 short strokes) is trivial.
 * The loop only runs while something is moving, so an idle dial costs nothing.
 *
 * Feel: drag follows the finger (a quick swipe covers more ground), release flings with friction, then the dial
 * springs onto the nearest tick; past either end it rubber-bands back. Keyboard: arrows / PageUp / PageDown / Home / End.
 */
const STEP = (3 * Math.PI) / 180;                 // angle between two ticks (measured from the reference)
const VISIBLE = 0.98;                             // radians shown either side of the needle

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

export function createHapticDial(host, { min, max, value, onChange }) {
  const canvas = host.querySelector('canvas');
  const label = host.querySelector('.hd-value');
  const ctx = canvas.getContext('2d');
  const clamp = (v) => Math.min(max, Math.max(min, v));
  /** Past either end the dial still follows the finger a little, with growing resistance. */
  const rubber = (p) => (p < min ? min - Math.min(6, (min - p) * 0.4) : p > max ? max + Math.min(6, (p - max) * 0.4) : p);

  let W = 0, H = 0, dpr = 1;
  let raw = clamp(value), vel = 0;                // position in value-units, velocity in units/s
  let shown = Math.round(raw);                    // last integer value reported
  let dragging = false, pending = false;          // pending = a change still needs its "final" callback
  let startRaf = 0, last = 0;
  let lastX = 0, lastT = 0;

  const pxPerUnit = () => W * 0.448 * STEP;       // arc length between two ticks

  /* Theme colours (re-read whenever the dial opens or is touched, so a theme switch is picked up). */
  let ink = [255, 255, 255], cool = [10, 132, 255], warm = [255, 159, 10];
  function readTheme() {
    if (typeof window.getComputedStyle !== 'function') return;
    const cs = window.getComputedStyle(host);
    const rgb = (name, fallback) => {
      const v = cs.getPropertyValue(name).trim();
      if (!v) return fallback;
      ctx.fillStyle = '#000'; ctx.fillStyle = v;                         // the canvas normalises any CSS colour for us
      const n = ctx.fillStyle;
      if (n[0] === '#') return [1, 3, 5].map((i) => parseInt(n.slice(i, i + 2), 16));
      const m = n.match(/[\d.]+/g);
      return m ? m.slice(0, 3).map(Number) : fallback;
    };
    ink = rgb('--text-primary', ink); cool = rgb('--active-blue', cool); warm = rgb('--active-light', warm);
  }

  function paintLabel() {
    label.textContent = shown;
    host.setAttribute('aria-valuenow', shown);
    host.setAttribute('aria-valuetext', `${shown} milliseconds`);
  }

  function emit(final) {
    const v = clamp(Math.round(raw));
    if (v !== shown) { shown = v; paintLabel(); pending = true; onChange?.(v, false); }
    if (final && pending) { pending = false; onChange?.(shown, true); }
  }

  /* ───────────── drawing ───────────── */
  function draw() {
    if (!W) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const view = rubber(raw);
    const cx = W / 2, R = W * 0.448, cy = H * 0.484 + R, len = H * 0.13;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.4, W * 0.0046);

    const from = Math.max(min, Math.ceil(view - VISIBLE / STEP));
    const to = Math.min(max, Math.floor(view + VISIBLE / STEP));
    for (let i = from; i <= to; i++) {
      const th = (i - view) * STEP, a = Math.abs(th);
      const s = Math.sin(th), c = Math.cos(th);
      const y1 = cy - R * c;
      if (y1 > H + len) continue;
      const tint = mix(ink, th < 0 ? cool : warm, smooth(a / 0.34));
      const alpha = 0.96 * (1 - smooth((a - 0.45) / 0.6));
      ctx.strokeStyle = `rgba(${tint[0]},${tint[1]},${tint[2]},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(cx + R * s, y1);
      ctx.lineTo(cx + (R - len) * s, cy - (R - len) * c);
      ctx.stroke();
    }

    // needle: bright at the top, melting away toward the bottom edge
    const nw = Math.max(2.4, W * 0.0085), top = H * 0.4 + nw / 2;
    const g = ctx.createLinearGradient(0, top, 0, H);
    const inkRGB = ink.join(',');
    g.addColorStop(0, `rgba(${inkRGB},1)`); g.addColorStop(0.6, `rgba(${inkRGB},.92)`); g.addColorStop(1, `rgba(${inkRGB},0)`);
    ctx.strokeStyle = g; ctx.lineWidth = nw;
    ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, H); ctx.stroke();
  }

  /* ───────────── motion ───────────── */
  function frame(t) {
    startRaf = 0;
    const dt = Math.min(0.04, (t - last) / 1000 || 0.016); last = t;
    let moving = dragging;

    if (!dragging) {
      if (raw < min || raw > max) {                                   // rubber band back inside
        const edge = raw < min ? min : max;
        raw += (edge - raw) * (1 - Math.exp(-dt * 16)); vel = 0;
        if (Math.abs(edge - raw) > 0.003) moving = true; else raw = edge;
      } else if (Math.abs(vel) > 3) {                                 // fling with friction
        raw += vel * dt; vel *= Math.exp(-dt * 4.2); moving = true;
        if (raw < min || raw > max) vel *= 0.35;                      // hit an end: let the rubber band take over
      } else {                                                        // settle exactly on a tick
        const to = Math.round(raw), d = to - raw;
        if (Math.abs(d) > 0.003) { raw += d * (1 - Math.exp(-dt * 20)); vel = 0; moving = true; } else raw = to;
      }
    }

    emit(!moving);
    draw();
    if (moving) kick();
  }
  function kick() { if (!startRaf) { last = performance.now(); startRaf = requestAnimationFrame(frame); } }

  /* ───────────── input ───────────── */
  host.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    dragging = true; vel = 0; lastX = e.clientX; lastT = e.timeStamp; readTheme();
    host.setPointerCapture?.(e.pointerId); host.classList.add('is-drag'); kick();
  });
  host.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dt = Math.max(1, e.timeStamp - lastT);
    const gain = 1 + Math.min(1.2, (Math.abs(dx) / dt) * 0.8);        // a quick swipe covers more ground
    const du = (-dx / pxPerUnit()) * gain;                            // dragging left brings higher values to the needle
    raw += du;
    vel = vel * 0.55 + (du / (dt / 1000)) * 0.45;
    lastX = e.clientX; lastT = e.timeStamp; kick();
  });
  const release = (e) => {
    if (!dragging) return;
    dragging = false; host.classList.remove('is-drag');
    if (e.timeStamp - lastT > 90) vel = 0;                            // held still before letting go → no fling
    kick();
  };
  host.addEventListener('pointerup', release);
  host.addEventListener('pointercancel', release);

  host.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key];
    if (k !== undefined) raw = clamp(Math.round(raw) + k);
    else if (e.key === 'Home') raw = min; else if (e.key === 'End') raw = max; else return;
    e.preventDefault(); vel = 0; kick();
  });

  /* ───────────── size ───────────── */
  function resize() {
    W = host.clientWidth; H = host.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    draw();
  }
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(host); else resize();
  readTheme(); paintLabel(); resize();

  return {
    value: () => shown,
    /** Jump to a value (used when the sheet opens). */
    set(v) { raw = clamp(v); vel = 0; shown = Math.round(raw); pending = false; readTheme(); paintLabel(); draw(); },
  };
}
