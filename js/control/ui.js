  // ── UI helpers ──
  function showToast(msg, type = 'default') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast show' + (type === 'warn' ? ' toast-warn' : '');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 2400);
  }

  function openSheet(id) {
    document.getElementById('overlay').classList.add('show');
    document.getElementById(id).classList.add('show');
  }
  function closeSheet(id) {
    document.getElementById(id).classList.remove('show');
    if (!document.querySelector('.sheet.show')) {
      document.getElementById('overlay').classList.remove('show');
    }
  }
  function closeAllSheets() {
    document.querySelectorAll('.sheet').forEach(s => s.classList.remove('show'));
    document.getElementById('overlay').classList.remove('show');
  }

  // ── Rename ──
  function openRenameSheet() {
    const input = document.getElementById('renameInput');
    input.value = getDeviceName() === deviceId ? '' : getDeviceName();
    openSheet('renameSheet');
    setTimeout(() => input.focus(), 300);
  }
  function saveDeviceName() {
    const val = document.getElementById('renameInput').value.trim();
    if (!val) { showToast('Please enter a name'); return; }
    const names = getDeviceNames();
    names[deviceId] = val;
    saveDeviceNames(names);
    updateDeviceDisplay();
    closeSheet('renameSheet');
    showToast('Device renamed');
  }

