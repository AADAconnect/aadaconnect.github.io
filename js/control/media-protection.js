  // ── Hero Image Download Protection ──
  (function() {
    function blockEvent(e) { e.preventDefault(); return false; }
    document.addEventListener('DOMContentLoaded', function() {
      const img = document.getElementById('heroImage');
      if (img) {
        img.addEventListener('contextmenu', blockEvent);
        img.addEventListener('dragstart', blockEvent);
        img.addEventListener('mousedown', blockEvent);
      }
      const shield = img && img.nextElementSibling;
      if (shield && shield.classList.contains('hero-image-shield')) {
        shield.addEventListener('contextmenu', blockEvent);
        shield.addEventListener('dragstart', blockEvent);
        shield.addEventListener('mousedown', blockEvent);
      }
    });
  })();
