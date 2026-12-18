import { escapeHtml } from '../../core/dom.js';
import { deviceState } from '../../core/device-service.js';
import { roomsStore } from '../../core/rooms-store.js';
import { ASSETS } from '../../core/config.js';

/**
 * Device card rendering. A card is built once from a template, then ALL of its dynamic state
 * (online/offline, ON/OFF, pending) is painted by applyCardState() — so a status change updates one
 * card in place instead of rebuilding the whole grid.
 */
let flipSeq = 0;

export function cardMarkup(device, quickControl) {
  const id = escapeHtml(device.device_id);
  const name = escapeHtml(roomsStore.nameOf(device.device_id));
  const head = `
    <div class="d-header">
      <div class="d-info">
        <div class="d-name" title="${id}">${name}</div>
        <div class="d-status-row"><span class="card-status-dot"></span><div class="d-state"></div></div>
      </div>
      <button type="button" class="d-more-btn" data-action="card-menu" aria-label="Device menu"><i class="fa-solid fa-ellipsis-vertical"></i></button>
    </div>`;
  if (quickControl) {
    return `${head}
    <div class="d-bottom has-toggle no-icon">
      <label class="card-toggle">
        <input type="checkbox" aria-label="Power">
        <div class="card-toggle-track"><i class="fa-solid fa-power-off"></i></div>
      </label>
    </div>
    <img src="${ASSETS.deviceImage}" alt="" class="d-model-large" draggable="false">`;
  }
  return `${head}
    <img src="${ASSETS.deviceImage}" alt="" class="d-model-large centered" draggable="false">`;
}

/** Paint live state onto a card element. */
export function applyCardState(card) {
  const id = card.dataset.deviceId;
  const msg = deviceState.onlineText(id);
  const checking = deviceState.isChecking(id);
  const online = deviceState.isOnline(id);
  const effective = deviceState.effectivePower(id);
  const known = deviceState.power(id);

  card.classList.toggle('online', online);
  card.classList.toggle('checking', checking);
  card.classList.toggle('power-on', effective === 'ON' && !!card.querySelector('.card-toggle'));

  const suffix = (checking || online) ? '' : known === 'ON' ? ' (ON)' : known === 'OFF' ? ' (OFF)' : '';
  const stateEl = card.querySelector('.d-state');
  if (stateEl) stateEl.textContent = msg + suffix;

  const toggle = card.querySelector('.card-toggle');
  if (toggle) {
    const input = toggle.querySelector('input');
    input.checked = effective === 'ON';
    input.disabled = !online;
    toggle.classList.toggle('pending', !!deviceState.pending(id));
  }
}

export function stampBentoCount(grid) {
  const cards = grid.querySelectorAll('.device-card');
  const n = cards.length;
  grid.dataset.count = n <= 6 ? String(n) : '6+';
  const isBento = grid.classList.contains('layout-bento');
  const heroCount = [1, 3, 5].includes(n) || n >= 6;
  cards.forEach((card, i) => {
    const img = card.querySelector('.d-model-large');
    if (isBento && i === 0 && heroCount) {
      card.classList.add('bento-hero');
      if (img && card.firstChild !== img) card.insertBefore(img, card.firstChild);
    } else {
      card.classList.remove('bento-hero');
      if (img && card.lastChild !== img) card.appendChild(img);
    }
  });
}

/* ── Card motion: staggered entrance for new cards + FLIP slide for reordered ones ── */
export function captureRects(grid) {
  const map = new Map();
  grid.querySelectorAll('.device-card[data-device-id]').forEach(el => map.set(el.dataset.deviceId, el.getBoundingClientRect()));
  return map;
}

export function animateMotion(grid, firstRects) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = grid.querySelectorAll('.device-card[data-device-id]');
  if (reduce || !cards.length) return;
  let enterIndex = 0;
  const flips = [];
  cards.forEach((card) => {
    const first = firstRects.get(card.dataset.deviceId);
    if (!first) {
      card.style.setProperty('--enter-delay', `${Math.min(enterIndex * 32, 260)}ms`);
      card.classList.add('card-enter');
      enterIndex++;
      card.addEventListener('animationend', function done(e) {
        if (e.target !== card) return;
        card.classList.remove('card-enter');
        card.style.removeProperty('--enter-delay');
        card.removeEventListener('animationend', done);
      });
      return;
    }
    const last = card.getBoundingClientRect();
    const dx = first.left - last.left, dy = first.top - last.top;
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) flips.push({ card, dx, dy, token: ++flipSeq });
  });
  if (!flips.length) return;
  flips.forEach(f => {
    f.card._flipToken = f.token;
    f.card.classList.add('card-flipping');
    f.card.style.transition = 'none';
    f.card.style.transform = `translate(${f.dx}px, ${f.dy}px)`;
  });
  void grid.offsetHeight;                       // commit the inverted position
  requestAnimationFrame(() => {
    flips.forEach(({ card, token }) => {
      card.style.transition = 'transform var(--card-flip-duration) var(--card-ease)';
      card.style.transform = '';
      const cleanup = () => {
        if (card._flipToken !== token) return;
        card.style.transition = '';
        card.classList.remove('card-flipping');
      };
      const onEnd = (e) => {
        if (e.propertyName !== 'transform' || e.target !== card) return;
        card.removeEventListener('transitionend', onEnd);
        cleanup();
      };
      card.addEventListener('transitionend', onEnd);
      setTimeout(cleanup, 600);                 // safety net (background tab, interrupted transition)
    });
  });
}

/** Rebuild `grid` from `list`. */
export function renderCards(grid, list, { quickControl, inRoom = false, animate = true }) {
  const first = animate ? captureRects(grid) : null;      // a display:none grid has no geometry to animate from
  const frag = document.createDocumentFragment();
  list.forEach((device) => {
    const card = document.createElement('div');
    card.className = 'device-card' + (inRoom ? ' room-device-card' : '');
    card.dataset.deviceId = device.device_id;
    card.innerHTML = cardMarkup(device, quickControl);
    applyCardState(card);
    frag.appendChild(card);
  });
  grid.replaceChildren(frag);
  stampBentoCount(grid);
  if (animate) animateMotion(grid, first);
}

const skeletonCard = () => `
  <div class="skel-card" aria-hidden="true">
    <div class="skel" style="height:14px;width:68%"></div>
    <div class="skel" style="height:10px;width:42%;margin-top:9px"></div>
    <div class="skel" style="height:64px;width:64px;border-radius:18px;margin-top:auto"></div>
  </div>`;

export const emptyState = {
  connecting: [0, 1, 2, 3].map(skeletonCard).join(''),
  noDevices: `
    <div class="empty-hero">
      <img class="empty-art" src="${ASSETS.emptyDevices}" width="560" height="469" alt="" decoding="async" draggable="false">
      <div class="empty-title">No devices yet</div>
      <div class="empty-sub">Power on an AADA device, then add it here. Setup takes about a minute.</div>
      <button type="button" class="empty-cta" data-action="nav-add"><i class="fa-solid fa-plus"></i> Add a device</button>
    </div>`,
  noMatches: `
    <div class="state-block">
      <div class="state-icon"><i class="fa-solid fa-magnifying-glass"></i></div>
      <div class="state-title">No Matches</div>
      <div class="state-sub">Try adjusting your search or filter</div>
    </div>`,
  emptyRoom: `
    <div class="state-block">
      <div class="state-icon"><i class="fa-solid fa-circle-plus"></i></div>
      <div class="state-title">No Devices in This Room</div>
      <div class="state-sub">Tap "Add Device" above to put devices in this room</div>
    </div>`,
};
