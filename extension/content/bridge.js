// Runs in the extension's isolated world. It cannot touch page APIs, but it can
// read chrome.storage and publish the on/off state where the page-world patch
// can see it: a data attribute on <html>.
(() => {
  'use strict';

  const FLAG = 'data-blackcam';
  const root = document.documentElement;

  const apply = (enabled) => {
    root.setAttribute(FLAG, enabled ? '1' : '0');
  };

  try {
    chrome.storage.local.get({ enabled: true }, (result) => {
      apply(result.enabled !== false);
    });
  } catch {
    apply(true);
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.enabled) {
      apply(changes.enabled.newValue === true);
    }
  });
})();
