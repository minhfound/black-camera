function refreshBadge() {
  chrome.storage.local.get({ enabled: true }, (result) => {
    chrome.action.setBadgeBackgroundColor({ color: '#1f7a4d' });
    chrome.action.setBadgeText({ text: result.enabled !== false ? 'ON' : '' });
  });
}

chrome.runtime.onInstalled.addListener(refreshBadge);
chrome.runtime.onStartup.addListener(refreshBadge);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.enabled) refreshBadge();
});

refreshBadge();
