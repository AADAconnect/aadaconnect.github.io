  // ── MQTT ──
  function connectMQTT() {
    try {
      mqttClient = mqtt.connect('wss://y1dda1f8.ala.asia-southeast1.emqxsl.com:8084/mqtt', {
        username: 'AADAconnect', password: 'wMhtXcU86UtV-48'
      });
      mqttClient.on('connect', () => {
        updateConnectionStatus(true);
        mqttClient.subscribe(statusTopic);
        mqttClient.subscribe(ofTopic, () => { checkDeviceStatus(); });
      });
      mqttClient.on('message', (topic, message) => handleMQTTMessage(topic, message));
      const onErr = () => updateConnectionStatus(false);
      mqttClient.on('error', onErr);
      mqttClient.on('close', onErr);
    } catch(e) { updateConnectionStatus(false); }
  }

  function updateConnectionStatus(connected) {
    const dot = document.getElementById('mqttDot');
    const text = document.getElementById('connectionText');
    if (connected) {
      dot.className = 'conn-dot connected';
      text.textContent = 'Connected';
      startPingPolling();
    } else {
      dot.className = 'conn-dot';
      text.textContent = 'Disconnected';
      stopPingPolling();
      updatePingBadge(null);
    }
  }

  // ── Ping ──
  let pingInterval = null;
  let pingStartTime = null;

  function startPingPolling() {
    if (pingInterval) return;
    measurePing();
    pingInterval = setInterval(measurePing, 8000);
  }

  function stopPingPolling() {
    if (pingInterval) { clearInterval(pingInterval); pingInterval = null; }
  }

  function measurePing() {
    if (!mqttClient || !mqttClient.connected) return;
    pingStartTime = Date.now();
    try {
      mqttClient.publish('aada/ping', 'ping', {}, (err) => {
        if (!err && pingStartTime) {
          const latency = Date.now() - pingStartTime;
          updatePingBadge(latency);
          pingStartTime = null;
        } else {
          updatePingBadge(null);
          pingStartTime = null;
        }
      });
    } catch(e) { updatePingBadge(null); }
  }

  function updatePingBadge(ms) {
    const badge = document.getElementById('pingBadge');
    const text = document.getElementById('pingText');
    if (ms === null) {
      badge.className = 'ping-badge ping-fail';
      text.textContent = '—';
      return;
    }
    text.textContent = ms + ' ms';
    if (ms < 120) {
      badge.className = 'ping-badge ping-good';
    } else if (ms < 350) {
      badge.className = 'ping-badge ping-slow';
    } else {
      badge.className = 'ping-badge ping-fail';
    }
  }

  function handleMQTTMessage(topic, message) {
    const parts = topic.split('/');
    const last = parts[parts.length - 1];

    if (last === 'OF') {
      const raw = message.toString().trim();
      const lower = raw.toLowerCase();
      if (lower === 'check_status') return;
      if (deviceTimeout) { clearTimeout(deviceTimeout); deviceTimeout = null; }
      if (onlineCheckTimeout) { clearTimeout(onlineCheckTimeout); onlineCheckTimeout = null; }
      if (lower === 'offline') { deviceOnlineStatus[deviceId] = 'offline'; goOffline(); return; }
      deviceOnlineStatus[deviceId] = raw; isOnline = true;
      const msg = document.getElementById('statusMessage');
      if (!pendingCommand) {
        if (currentStatus === 'ON') applyPowerState('ON');
        else if (currentStatus === 'OFF') applyPowerState('OFF');
        else { msg.textContent = 'Online'; msg.className = 'power-status-text status-pending'; syncStatusPill(); }
      }
    }

    if (last === 'status') {
      const s = message.toString().trim().toUpperCase();
      handleStatusUpdate(s);
    }
  }

  function checkDeviceStatus(manualRefresh = false) {
    const hadValid = deviceOnlineStatus[deviceId] === 'ON' || deviceOnlineStatus[deviceId] === 'OFF';
    const alreadyOffline = !manualRefresh && (deviceOnlineStatus[deviceId] === 'offline' || !isOnline);
    deviceOnlineStatus[deviceId] = 'Checking...';

    const msg = document.getElementById('statusMessage');
    const btn = document.getElementById('powerBtnTactile');
    const glow = document.getElementById('heroGlow');

    if (!pendingCommand && !hadValid && !alreadyOffline) {
      msg.textContent = 'Checking device status...';
      msg.className = 'power-status-text status-checking';
      btn.className = 'power-toggle-switch disabled';
      btn.removeAttribute('data-last-known');
      glow.className = 'hero-glow';
      const wrap = document.getElementById('powerToggleWrap');
      if (wrap) wrap.classList.add('is-checking');
      syncStatusPill();
    }

    mqttClient.publish(ofTopic, 'check_status');

    onlineCheckTimeout = setTimeout(() => {
      if (deviceOnlineStatus[deviceId] === 'Checking...') {
        deviceOnlineStatus[deviceId] = 'offline'; goOffline();
      }
    }, 5000);
  }

  function showPendingState(command) {
    const btn = document.getElementById('powerBtnTactile');
    const msg = document.getElementById('statusMessage');
    const glow = document.getElementById('heroGlow');

    btn.className = 'power-toggle-switch toggle-pending';
    glow.className = 'hero-glow power-pending';
    msg.textContent = `Turning ${command === '1' ? 'ON' : 'OFF'}...`;
    msg.className = 'power-status-text status-pending';
    pendingStartTime = Date.now();
    syncStatusPill();
  }

  function hidePendingState(success = true) {
    // pending state is resolved by applyPowerState/goOffline setting the correct class
    pendingCommand = null; pendingStartTime = null;
  }

  function handleStatusUpdate(status) {
    if (onlineCheckTimeout) { clearTimeout(onlineCheckTimeout); onlineCheckTimeout = null; }
    if (statusTimeout) { clearTimeout(statusTimeout); statusTimeout = null; }

    const lower = status.toLowerCase();
    if (lower === 'offline') { goOffline(); return; }

    if (status === 'ON' || status === 'OFF') {
      isOnline = true;
      if (deviceOnlineStatus[deviceId] === 'Checking...' || deviceOnlineStatus[deviceId] === 'offline') {
        deviceOnlineStatus[deviceId] = status;
      }
      const wasConfirmed = pendingCommand !== null &&
        ((pendingCommand === '1' && status === 'ON') || (pendingCommand === '0' && status === 'OFF'));
      if (wasConfirmed) {
        hidePendingState(true);
        if (shouldHapticController() || shouldHapticAll()) hapticFeedback(getHapticIntensity());
      }
      currentStatus = status; lastKnownStatus = status;
      applyPowerState(status);
    } else { goOffline(); }
  }

  function goOffline() {
    isOnline = false; deviceOnlineStatus[deviceId] = 'offline';
    hidePendingState(false);
    const btn = document.getElementById('powerBtnTactile');
    const msg = document.getElementById('statusMessage');
    const glow = document.getElementById('heroGlow');
    const fade = document.getElementById('statusTopFade');

    btn.className = 'power-toggle-switch disabled';
    if (lastKnownStatus === 'ON') btn.setAttribute('data-last-known', 'ON');
    else if (lastKnownStatus === 'OFF') btn.setAttribute('data-last-known', 'OFF');
    else btn.removeAttribute('data-last-known');
    const wrap = document.getElementById('powerToggleWrap');
    if (wrap) wrap.classList.remove('is-checking');
    glow.className = 'hero-glow power-offline';
    if (fade) fade.className = 'status-top-fade fade-offline';
    document.getElementById('deviceCard') && document.getElementById('deviceCard').classList.remove('card-on');

    if (lastKnownStatus === 'ON') { msg.textContent = 'Last known: ON (offline)'; }
    else if (lastKnownStatus === 'OFF') { msg.textContent = 'Last known: OFF (offline)'; }
    else { msg.textContent = 'Device is offline'; }
    msg.className = 'power-status-text status-offline';
    syncStatusPill();
  }

  function performTogglePower() {
    if (!mqttClient || !mqttClient.connected) {
      showToast('Not connected to server', 'warn');
      const btn = document.getElementById('powerBtnTactile');
      btn.classList.remove('shake');
      void btn.offsetWidth; // reflow to restart animation
      btn.classList.add('shake');
      setTimeout(() => btn.classList.remove('shake'), 400);
      return;
    }
    if (!isOnline) {
      showToast('Device is offline', 'warn');
      const btn = document.getElementById('powerBtnTactile');
      btn.classList.remove('shake');
      void btn.offsetWidth;
      btn.classList.add('shake');
      setTimeout(() => btn.classList.remove('shake'), 400);
      return;
    }
    if (pendingCommand !== null) return;
    const command = currentStatus === 'ON' ? '0' : '1';
    pendingCommand = command;
    showPendingState(command);
    mqttClient.publish(controlTopic, command);
    if (statusTimeout) clearTimeout(statusTimeout);
    statusTimeout = setTimeout(() => { goOffline(); }, 5000);
  }
  
  /*
  function performRefresh() {
    if (!mqttClient || !mqttClient.connected) { alert('Not connected to server'); return; }
    const btn = document.getElementById('refreshButton');
    btn.style.transform = 'rotate(360deg)';
    btn.style.transition = 'transform 0.5s ease';
    setTimeout(() => { btn.style.transform = ''; btn.style.transition = ''; }, 500);
    checkDeviceStatus(true);
  }
  */
  let refreshRotation = 0;
  function performRefresh() {
    if (!mqttClient || !mqttClient.connected) { alert('Not connected to server'); return; }
    const btn = document.getElementById('refreshButton');
    refreshRotation += 180;
    btn.style.transition = 'transform 0.5s ease';
    btn.style.transform = `rotate(${refreshRotation}deg)`;
    checkDeviceStatus(true);
  }

  function performGoBack() { window.location.href = 'dashboard.html'; }

  // ── Boot ──
  window.onload = function() {
    init();
    renderEmojiPicker();

    document.getElementById('powerBtnTactile').addEventListener('click', withHaptic(performTogglePower));
    document.getElementById('backButton').addEventListener('click', withHaptic(performGoBack));
    document.getElementById('refreshButton').addEventListener('click', withHaptic(performRefresh));
    document.getElementById('themeButton').addEventListener('click', withHaptic(performToggleTheme));
    document.getElementById('renameBtn').addEventListener('click', openRenameSheet);
    document.getElementById('roomBtn').addEventListener('click', openRoomSheet);
    document.getElementById('deviceRoomBadge').addEventListener('click', openRoomSheet);
  };

