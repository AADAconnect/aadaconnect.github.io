  // ── Theme ──
  function loadTheme() {
    const saved = localStorage.getItem('theme') || localStorage.getItem('appTheme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
    localStorage.setItem('theme', saved);
    localStorage.setItem('appTheme', saved);
    updateThemeIcon(saved);
  }

  function updateThemeIcon(theme) {
    const icon = document.getElementById('themeIcon');
    if (theme === 'light') {
      icon.className = 'fa-solid fa-moon';
    } else {
      icon.className = 'fa-solid fa-sun';
    }
  }

  function performToggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    localStorage.setItem('appTheme', next); 
    updateThemeIcon(next);
  }

  window.addEventListener('storage', (e) => {
    if (e.key === 'theme' || e.key === 'appTheme') {
      const theme = e.newValue || 'dark';
      document.documentElement.setAttribute('data-theme', theme);
      updateThemeIcon(theme);
    }
  });

