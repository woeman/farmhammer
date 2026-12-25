// Makes the app installable and playable offline.
const register = () => navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Offline support is off:', err));

if ('serviceWorker' in navigator && window.isSecureContext) {
  // It saves the whole game, so it waits for the title. Otherwise the two would share a phone's slow connection.
  const { dataset } = document.body;
  if (dataset.screen !== 'loading') register();
  else {
    const watch = new MutationObserver(() => { if (dataset.screen !== 'loading') { watch.disconnect(); register(); } });
    watch.observe(document.body, { attributeFilter: ['data-screen'] });
  }
}
