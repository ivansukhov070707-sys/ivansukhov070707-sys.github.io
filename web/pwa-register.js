// Only app-shell assets are cached. API responses, photos and private uploads
// always use the network; this is not an offline catalog or offline map.
// Secure contexts include HTTPS and the browser's loopback-only local preview.
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js', { scope: '/' }).catch(() => {});
  });
}
