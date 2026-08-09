  // ── Haptic ──
  function shouldHapticController() { return localStorage.getItem('hapticsController') === 'true'; }
  function shouldHapticAll() { return localStorage.getItem('hapticsAll') === 'true'; }
  function getHapticIntensity() { const s = localStorage.getItem('hapticsIntensity'); return s ? parseInt(s) : 50; }
  function hapticFeedback(d) { if ('vibrate' in navigator && d > 0) navigator.vibrate(d); }
  function withHaptic(fn) {
    return function(event) {
      const id = event.currentTarget.id;
      if (shouldHapticAll() || (shouldHapticController() && id === 'powerBtnTactile')) hapticFeedback(getHapticIntensity());
      if (fn) fn(event);
    };
  }

