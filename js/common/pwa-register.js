// Registers the service worker so AADAconnect can be installed and used
// offline. Safe no-op in browsers without support, and safe on http(s)
// dev servers that aren't served over a secure context (registration will
// simply fail silently there).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('service-worker.js').catch((err) => {
      console.warn('AADAconnect: service worker registration failed', err);
    });
  });
}
