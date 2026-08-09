  // ── Timer Card Capsule ──
  let timerCapsuleRAF = null;
  let timerDurationSec = 0;

  function formatCountdown(totalSec) {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  }

  function showTimerCapsule() {
    const slot = document.getElementById('timerCardIconSlot');
    if (!slot) return;
    slot.classList.add('capsule-active');
    slot.innerHTML = `
      <div class="timer-card-capsule">
        <div class="timer-capsule-time" id="timerCapsuleTime">--:--</div>
        <div class="timer-capsule-bar-wrap">
          <div class="timer-capsule-bar" id="timerCapsuleBar" style="width:100%"></div>
        </div>
      </div>`;
    tickTimerCapsule();
  }

  function hideTimerCapsule() {
    if (timerCapsuleRAF) { cancelAnimationFrame(timerCapsuleRAF); timerCapsuleRAF = null; }
    const slot = document.getElementById('timerCardIconSlot');
    if (!slot) return;
    slot.classList.remove('capsule-active');
    slot.innerHTML = '<i class="fa-solid fa-hourglass-half"></i>';
  }

  function tickTimerCapsule() {
    if (timerCapsuleRAF) cancelAnimationFrame(timerCapsuleRAF);
    (function tick() {
      if (!timerEndTime) return;
      const rem = Math.max(0, Math.ceil((timerEndTime - Date.now()) / 1000));
      const timeEl = document.getElementById('timerCapsuleTime');
      const barEl  = document.getElementById('timerCapsuleBar');
      if (timeEl) timeEl.textContent = formatCountdown(rem);
      if (barEl && timerDurationSec > 0) barEl.style.width = (rem / timerDurationSec * 100).toFixed(2) + '%';
      if (rem <= 0) return;
      timerCapsuleRAF = requestAnimationFrame(tick);
    })();
  }

  window.onbeforeunload = function() {
    if (mqttClient && mqttClient.connected) mqttClient.end();
    if (deviceTimeout) clearTimeout(deviceTimeout);
    if (onlineCheckTimeout) clearTimeout(onlineCheckTimeout);
    if (statusTimeout) clearTimeout(statusTimeout);
    stopPingPolling();
  };

