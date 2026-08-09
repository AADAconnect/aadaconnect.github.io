  let provisioningData = null;

  function initTheme() {
    const saved = localStorage.getItem('appTheme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
  }

  document.getElementById('togglePassword').addEventListener('click', function() {
    const input = document.getElementById('wifiPassword');
    const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
    input.setAttribute('type', type);
    this.innerHTML = type === 'text'
      ? '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>'
      : '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>';
  });

  function init() {
    initTheme();
    const provStr = sessionStorage.getItem('provisioning');
    if (!provStr) {
      alert('No device to configure');
      window.location.href = 'dashboard.html';
      return;
    }
    provisioningData = JSON.parse(provStr);
    document.getElementById('deviceCode').textContent = provisioningData.device_id;
  }

