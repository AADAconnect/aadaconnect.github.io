  function sendCredentials(event) {
    event.preventDefault();
    const ssid = document.getElementById('ssid').value.trim();
    const wifiPassword = document.getElementById('wifiPassword').value;
    const submitBtn = document.getElementById('submitBtn');
    if (!ssid || !wifiPassword) { showStatus('Please fill in all fields', 'error'); return; }
    const payload = {
      ssid, pass: wifiPassword,
      hashed_email: provisioningData.hashed_email,
      hashed_password: provisioningData.hashed_password,
      device_id: provisioningData.device_id
    };
    submitBtn.disabled = true;
    showStatus('Sending configuration to device…', 'info');
    fetch('http://192.168.4.1/prov', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(response => {
      if (response.ok) return response.text();
      throw new Error('Failed to configure device');
    })
    .then(() => {
      showStatus('Device configured! Connecting to your network…', 'success');
      sessionStorage.removeItem('provisioning');
      setTimeout(() => { window.location.href = 'dashboard.html'; }, 2500);
    })
    .catch(() => {
      showStatus('Could not reach device. Make sure you are connected to AADA-Plug WiFi.', 'error');
      submitBtn.disabled = false;
    });
  }

  function showStatus(message, type) {
    const el = document.getElementById('statusMessage');
    el.textContent = message;
    el.className = 'status-msg ' + type;
  }

  let confirmCallback = null;

  function showConfirm(title, body, onOk) {
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmBody').textContent = body;
    confirmCallback = onOk;
    const overlay = document.getElementById('confirmOverlay');
    overlay.classList.add('visible');
    document.getElementById('confirmOkBtn').onclick = function() {
      const cb = confirmCallback;
      closeConfirm();
      if(cb) cb();
    };
  }

  function closeConfirm() {
    document.getElementById('confirmOverlay').classList.remove('visible');
    confirmCallback = null;
  }

  // Tap backdrop to cancel
  document.getElementById('confirmOverlay').addEventListener('click', function(e) {
    if(e.target === this) closeConfirm();
  });

  function goHome() {
    showConfirm(
      'Return to Dashboard?',
      'Device setup will be cancelled and your progress will be lost.',
      function() {
        sessionStorage.removeItem('provisioning');
        window.location.href = 'dashboard.html';
      }
    );
  }

  function goBack() {
    showConfirm(
      'Cancel Setup?',
      'Are you sure? Device setup will be cancelled.',
      function() {
        sessionStorage.removeItem('provisioning');
        window.location.href = 'dashboard.html';
      }
    );
  }

  window.onload = init;
