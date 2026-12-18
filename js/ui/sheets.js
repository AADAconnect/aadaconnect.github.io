import { openLayer, closeLayer, hasLayer } from '../core/navigation.js';

/**
 * Bottom-sheet controller for one view.
 *   markup:  <div class="overlay" data-role="overlay"></div>
 *            <div class="sheet" data-sheet="settings"> <div class="sheet-handle-area">…</div> … </div>
 * Opening a sheet registers a history layer, so the Android Back gesture closes the sheet first
 * instead of leaving the screen. Opening a second sheet swaps it in place.
 *
 * Handles work: a sheet opens at its natural ("peek") height; drag the handle/header UP to take it full screen,
 * DOWN to collapse it and, from the peek height, further down to dismiss. A quick flick or a tap on the handle
 * toggles. Dragging moves the sheet's height live and the release settles with a spring-like ease. Phones only —
 * on laptops sheets are centred dialogs.
 */
const FULL = 'calc(100dvh - env(safe-area-inset-top, 0px) - 10px)';     // "full screen": leaves a thin gap under the status bar
const SETTLE = 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), height 0.34s cubic-bezier(0.22, 1, 0.36, 1)';
const CENTER = 'translateX(-50%)';
const desktop = () => window.matchMedia('(min-width: 1024px)').matches;

export function createSheets(root) {
  const overlay = root.querySelector('[data-role="overlay"]');
  const all = () => root.querySelectorAll('[data-sheet]');
  const timers = new WeakMap();
  let openName = null;

  /** Forget any drag/expand state (inline styles). Deferred on close so the slide-out keeps its full height. */
  function reset(sheet) {
    clearTimeout(timers.get(sheet)); timers.delete(sheet);
    sheet.style.height = ''; sheet.style.maxHeight = ''; sheet.style.transform = ''; sheet.style.transition = '';
    delete sheet.dataset.full; delete sheet.dataset.peek;
    sheet.classList.remove('is-dragging');
  }
  function hide() {
    overlay.classList.remove('show');
    all().forEach((el) => {
      const wasShown = el.classList.contains('show');
      el.classList.remove('show');
      if (wasShown && (el.dataset.full || el.style.height)) { clearTimeout(timers.get(el)); timers.set(el, setTimeout(() => reset(el), 380)); }
    });
    openName = null;
  }
  overlay.addEventListener('click', () => closeLayer());

  /* ───────────── drag to expand / collapse / dismiss ───────────── */
  function attach(sheet) {
    const grab = sheet.querySelector('.sheet-handle-area');
    if (!grab) return;
    let d = null;

    grab.addEventListener('pointerdown', (e) => {
      if (e.button || desktop() || e.target.closest('button, a, input, select, textarea')) return;
      clearTimeout(timers.get(sheet));
      const wasFull = sheet.dataset.full === '1';
      sheet.style.transition = 'none';
      const startH = sheet.offsetHeight;                                  // measured WITH the CSS height cap: a tall sheet (Settings) is capped at 72vh
      sheet.style.maxHeight = 'none'; sheet.style.height = startH + 'px'; // pin it, then the cap can go
      sheet.style.height = FULL; const fullH = sheet.offsetHeight;        // measure the full height once
      sheet.style.height = startH + 'px';
      const peekH = wasFull ? (+sheet.dataset.peek || Math.min(startH, window.innerHeight * 0.72)) : startH;
      d = { y0: e.clientY, t0: e.timeStamp, lastY: e.clientY, lastT: e.timeStamp, vy: 0, startH, peekH, fullH, wasFull, H: startH, ty: 0 };
      sheet.classList.add('is-dragging');
      grab.setPointerCapture?.(e.pointerId);
    });

    grab.addEventListener('pointermove', (e) => {
      if (!d) return;
      const h = d.startH - (e.clientY - d.y0);                              // up grows the sheet, down shrinks it
      d.H = Math.min(d.fullH, Math.max(d.peekH, h));
      d.ty = Math.max(0, d.peekH - h);                                      // pulled below its resting height → slides away
      const dt = Math.max(1, e.timeStamp - d.lastT);
      d.vy = d.vy * 0.5 + ((e.clientY - d.lastY) / dt) * 0.5;               // px/ms, positive = downward
      d.lastY = e.clientY; d.lastT = e.timeStamp;
      sheet.style.height = d.H + 'px';
      sheet.style.transform = `${CENTER} translateY(${d.ty}px)`;
    });

    const end = (e) => {
      if (!d) return;
      const s = d; d = null;
      sheet.classList.remove('is-dragging');
      if (e.type === 'pointercancel') return settle(sheet, s, s.wasFull ? 'full' : 'peek');
      const moved = Math.abs(e.clientY - s.y0), quick = e.timeStamp - s.t0 < 350;
      let target;
      if (moved < 6 && quick) target = s.wasFull ? 'peek' : 'full';          // a tap on the handle toggles
      else if (s.ty > 0) target = (s.ty > 90 || s.vy > 0.6) ? 'close' : 'peek';
      else {
        const span = Math.max(1, s.fullH - s.peekH), frac = (s.H - s.peekH) / span;
        target = s.vy < -0.45 ? 'full' : s.vy > 0.45 ? 'peek' : frac > (s.wasFull ? 0.7 : 0.3) ? 'full' : 'peek';
      }
      if (target === 'full' && span0(s) <= 24) target = 'peek';              // nothing to gain when it is already (almost) full height
      settle(sheet, s, target);
    };
    grab.addEventListener('pointerup', end);
    grab.addEventListener('pointercancel', end);
  }
  const span0 = (s) => s.fullH - s.peekH;

  function settle(sheet, s, target) {
    if (target === 'close') {                                               // release the inline styles → the CSS slide-out takes over
      sheet.style.transition = ''; sheet.style.transform = '';
      closeLayer();
      return;
    }
    sheet.style.transition = SETTLE;
    sheet.style.transform = `${CENTER} translateY(0)`;
    sheet.style.height = target === 'full' ? FULL : s.peekH + 'px';
    clearTimeout(timers.get(sheet));
    timers.set(sheet, setTimeout(() => {
      sheet.style.transition = ''; sheet.style.transform = '';
      if (target === 'full') { sheet.dataset.full = '1'; sheet.dataset.peek = s.peekH; }
      else reset(sheet);                                                    // back to natural height (no explicit px left behind)
    }, 360));
  }

  all().forEach(attach);

  return {
    open(name) {
      const el = root.querySelector(`[data-sheet="${name}"]`);
      if (!el) return;
      reset(el);                       // always starts at its natural height
      openLayer(hide);                 // swaps (and hides) any sheet that is currently open
      overlay.classList.add('show');
      el.classList.add('show');
      openName = name;
    },
    close: () => closeLayer(),
    get current() { return openName; },
    get isOpen() { return openName !== null && hasLayer(); },
    /** Hide without history (used internally when a layer is replaced). */
    _hide: hide,
  };
}
