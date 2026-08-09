  // ── Timer ──
  let timerSelectedAction = 'ON';
  let activeTimer = null;
  let timerEndTime = null;

  function openTimerSheet() { openSheet('timerSheet'); initDrumPickers(); }

  // ── Drum Picker ──
  let drumInitialized = false;

  function drumHaptic() {
    if ('vibrate' in navigator) navigator.vibrate(8);
  }

  function buildDrumCol(colEl, count, initialVal) {
    colEl.innerHTML = '';
    const ITEM_H = 64;
    const topSpacer = document.createElement('div');
    topSpacer.className = 'timer-picker-spacer';
    colEl.appendChild(topSpacer);
    for (let i = 0; i < count; i++) {
      const item = document.createElement('div');
      item.className = 'timer-picker-item';
      item.textContent = String(i).padStart(2, '0');
      colEl.appendChild(item);
    }
    const botSpacer = document.createElement('div');
    botSpacer.className = 'timer-picker-spacer';
    colEl.appendChild(botSpacer);
    // Scroll to initial value — defer so layout is painted
    requestAnimationFrame(() => {
      colEl.scrollTop = initialVal * ITEM_H;
    });
  }

  function attachDrumScroll(colEl, inputId, max) {
    const ITEM_H = 64;
    let lastSnapped = -1;
    let scrollTimer = null;
    let tapping = false;

    colEl.addEventListener('scroll', () => {
      const snapped = Math.round(colEl.scrollTop / ITEM_H);
      const val = Math.max(0, Math.min(snapped, max - 1));

      if (val !== lastSnapped) {
        lastSnapped = val;
        drumHaptic();
        document.getElementById(inputId).value = val;
        updateTimerPreview();
      }

      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        colEl.scrollTo({ top: val * ITEM_H, behavior: 'smooth' });
      }, 80);
    }, { passive: true });

    // Tap-to-edit: detect tap on the centred (selected) item
    colEl.addEventListener('click', (e) => {
      if (tapping) return;
      const snapped = Math.round(colEl.scrollTop / ITEM_H);
      const clickedItem = e.target.closest('.timer-picker-item');
      if (!clickedItem) return;

      // Only respond if tapping the currently selected (centred) item
      const items = colEl.querySelectorAll('.timer-picker-item');
      const clickedIdx = Array.from(items).indexOf(clickedItem);
      if (clickedIdx !== snapped) {
        // Scroll to the tapped item instead
        colEl.scrollTo({ top: clickedIdx * ITEM_H, behavior: 'smooth' });
        return;
      }

      tapping = true;
      const wrap = colEl.closest('.timer-picker-col-wrap');
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.inputMode = 'numeric';
      inp.min = 0;
      inp.max = max - 1;
      inp.value = snapped;
      inp.className = 'drum-tap-input';
      inp.setAttribute('autocomplete', 'off');
      wrap.appendChild(inp);

      // Select all on focus so user types over existing value
      inp.focus();
      inp.select();

      function commit() {
        let val = parseInt(inp.value);
        if (isNaN(val)) val = snapped;
        val = Math.max(0, Math.min(val, max - 1));
        document.getElementById(inputId).value = val;
        updateTimerPreview();
        lastSnapped = val;
        drumHaptic();
        inp.remove();
        tapping = false;
        // Scroll drum to match
        requestAnimationFrame(() => {
          colEl.scrollTo({ top: val * ITEM_H, behavior: 'smooth' });
        });
      }

      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          commit();
          // Move focus to next drum column (hours → minutes → seconds)
          const colOrder = ['drumHours', 'drumMinutes', 'drumSeconds'];
          const currentColId = colEl.id;
          const currentIdx = colOrder.indexOf(currentColId);
          if (currentIdx !== -1 && currentIdx < colOrder.length - 1) {
            const nextCol = document.getElementById(colOrder[currentIdx + 1]);
            if (nextCol) {
              // Simulate a click on the centered item of the next column
              setTimeout(() => {
                const ITEM_H = 64;
                const snappedNext = Math.round(nextCol.scrollTop / ITEM_H);
                const items = nextCol.querySelectorAll('.timer-picker-item');
                if (items[snappedNext]) items[snappedNext].click();
              }, 50);
            }
          }
        }
        if (e.key === 'Escape') { inp.remove(); tapping = false; }
      });
      inp.addEventListener('blur', () => {
        // Small delay so Enter keydown fires first
        setTimeout(() => { if (tapping) commit(); }, 100);
      });
      // Stop scroll events from propagating through the input
      inp.addEventListener('wheel', e => e.stopPropagation(), { passive: false });
    });
  }

  function initDrumPickers() {
    if (drumInitialized) return;
    drumInitialized = true;
    const h = parseInt(document.getElementById('timerHours').value)   || 0;
    const m = parseInt(document.getElementById('timerMinutes').value) || 30;
    const s = parseInt(document.getElementById('timerSeconds').value) || 0;
    buildDrumCol(document.getElementById('drumHours'),   24, h);
    buildDrumCol(document.getElementById('drumMinutes'), 60, m);
    buildDrumCol(document.getElementById('drumSeconds'), 60, s);
    attachDrumScroll(document.getElementById('drumHours'),   'timerHours',   24);
    attachDrumScroll(document.getElementById('drumMinutes'), 'timerMinutes', 60);
    attachDrumScroll(document.getElementById('drumSeconds'), 'timerSeconds', 60);
  }

  function updateTimerPreview() {
    // No separate preview element — the drum IS the display
  }

  function setQuickTimer(h, m, s) {
    document.getElementById('timerHours').value   = h;
    document.getElementById('timerMinutes').value = m;
    document.getElementById('timerSeconds').value = s;
    drumInitialized = false;
    initDrumPickers();
  }

  function selectTimerAction(action) {
    timerSelectedAction = action;
    ['ON','OFF','TOGGLE'].forEach(a => {
      document.getElementById('timerAction' + (a === 'ON' ? 'On' : a === 'OFF' ? 'Off' : 'Toggle')).classList.toggle('selected', a === action);
    });
  }

  function startTimer() {
    const h = parseInt(document.getElementById('timerHours').value) || 0;
    const m = parseInt(document.getElementById('timerMinutes').value) || 0;
    const s = parseInt(document.getElementById('timerSeconds').value) || 0;
    const total = h * 3600 + m * 60 + s;
    if (total <= 0) { showToast('Set a duration first'); return; }
    if (activeTimer) clearTimeout(activeTimer);
    timerDurationSec = total;
    timerEndTime = Date.now() + total * 1000;
    activeTimer = setTimeout(() => {
      activeTimer = null;
      timerEndTime = null;
      timerDurationSec = 0;
      hideTimerCapsule();
      document.getElementById('timerCard').classList.remove('active-feature');
      showToast(`Timer ended — action: ${timerSelectedAction}`);
    }, total * 1000);
    document.getElementById('timerCard').classList.add('active-feature');
    const label = `${h > 0 ? h + 'h ' : ''}${m > 0 ? m + 'm ' : ''}${s > 0 ? s + 's' : ''}`.trim();
    showToast(`Timer set for ${label}`);
    showTimerCapsule();
    closeSheet('timerSheet');
  }

  function cancelTimer() {
    if (activeTimer) { clearTimeout(activeTimer); activeTimer = null; }
    timerEndTime = null;
    timerDurationSec = 0;
    hideTimerCapsule();
    document.getElementById('timerCard').classList.remove('active-feature');
    showToast('Timer cancelled');
    closeSheet('timerSheet');
  }

