  // ── Init ──
  function init() {
    loadTheme();

    deviceId = sessionStorage.getItem('active_device');
    if (!deviceId) { alert('No device selected'); window.location.href = 'dashboard.html'; return; }

    const userStr = sessionStorage.getItem('current_user');
    if (!userStr) { alert('Not logged in'); window.location.href = 'login.html'; return; }

    try { currentUser = JSON.parse(userStr); }
    catch { alert('Session error'); window.location.href = 'login.html'; return; }

    controlTopic = `smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/${deviceId}/control`;
    statusTopic = `smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/${deviceId}/status`;
    ofTopic = `smartplug/${currentUser.hashed_email}/${currentUser.hashed_password}/${deviceId}/OF`;

    updateDeviceDisplay();

    try {
      const cachedStatus = sessionStorage.getItem('device_status_cache');
      if (cachedStatus) {
        const cache = JSON.parse(cachedStatus);
        if (cache && typeof cache === 'object') {
          const cacheAge = Date.now() - (cache.timestamp || 0);
          if (cacheAge < 10000 && cache.status && typeof cache.status === 'string') {
            const validStatuses = ['ON', 'OFF', 'offline'];
            const norm = cache.status.toUpperCase();
            if (validStatuses.includes(norm) || validStatuses.includes(cache.status)) {
              if (cache.status === 'offline') {
                lastKnownStatus = null; isOnline = false;
                deviceOnlineStatus[deviceId] = 'offline'; goOffline();
              } else if (norm === 'ON' || norm === 'OFF') {
                currentStatus = norm; lastKnownStatus = norm;
                isOnline = cache.isOnline === true;
                deviceOnlineStatus[deviceId] = norm;
                if (norm === 'ON') applyPowerState('ON');
                else applyPowerState('OFF');
              }
            }
          }
        }
        sessionStorage.removeItem('device_status_cache');
      }
    } catch(e) { sessionStorage.removeItem('device_status_cache'); }

    connectMQTT();
  }

  // Sync the new status pill UI from statusMessage class
  function syncStatusPill() {
    // no-op: pill removed, status-text is now visible inline
  }

  function setToggleState(state) {
    // state: 'on' | 'off' | 'pending' | 'offline'
    const sw = document.getElementById('powerBtnTactile');
    const card = document.getElementById('deviceCard');
    const row = document.getElementById('powerToggleRow');
    if (!sw) return;
    sw.classList.remove('toggle-on', 'toggle-pending', 'toggle-checking', 'disabled');
    card && card.classList.remove('card-on');
    row && row.classList.remove('row-on');
    const wrap = document.getElementById('powerToggleWrap');
    if (wrap) wrap.classList.remove('is-checking');
    if (state === 'on') {
      sw.classList.add('toggle-on');
      card && card.classList.add('card-on');
      row && row.classList.add('row-on');
    } else if (state === 'pending') {
      sw.classList.add('toggle-pending');
    } else if (state === 'offline') {
      sw.classList.add('disabled');
    }
  }

  function applyPowerState(state) {
    const btn = document.getElementById('powerBtnTactile');
    const msg = document.getElementById('statusMessage');
    const glow = document.getElementById('heroGlow');
    const fade = document.getElementById('statusTopFade');

    if (state === 'ON') {
      btn.className = 'power-toggle-switch toggle-on';
      btn.removeAttribute('data-last-known');
      const wrap = document.getElementById('powerToggleWrap');
      if (wrap) wrap.classList.remove('is-checking');
      glow.className = 'hero-glow power-on';
      msg.textContent = 'Device is ON';
      msg.className = 'power-status-text status-on';
      if (fade) fade.className = 'status-top-fade fade-on';
      document.getElementById('deviceCard') && document.getElementById('deviceCard').classList.add('card-on');
      document.getElementById('powerToggleRow') && document.getElementById('powerToggleRow').classList.add('row-on');
      document.getElementById('deviceIconWrap') && (document.getElementById('deviceIconWrap').style.cssText = '');
    } else if (state === 'OFF') {
      btn.className = 'power-toggle-switch';
      btn.removeAttribute('data-last-known');
      const wrap = document.getElementById('powerToggleWrap');
      if (wrap) wrap.classList.remove('is-checking');
      glow.className = 'hero-glow power-off';
      msg.textContent = 'Device is OFF';
      msg.className = 'power-status-text status-off';
      if (fade) fade.className = 'status-top-fade fade-off';
      document.getElementById('deviceCard') && document.getElementById('deviceCard').classList.remove('card-on');
      document.getElementById('powerToggleRow') && document.getElementById('powerToggleRow').classList.remove('row-on');
    }
    syncStatusPill();
  }

