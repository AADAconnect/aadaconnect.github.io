  // ── Show Toast Notification ───────────────────────────────────────────
  function showToast(message) {
    const toast = document.getElementById('toastNotification');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
  }

  // ── Animated Premium Transition ───────────────────────────────────────
  function showSuccessTransition(title, subtitle, href) {
    const transition = document.getElementById('premiumTransition');
    document.getElementById('premiumTitle').textContent = title;
    document.getElementById('premiumSubtitleText').textContent = subtitle;

    transition.classList.add('active');

    setTimeout(() => { window.location.href = href; }, 2500);
  }

