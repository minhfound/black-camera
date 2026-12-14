const toggle = document.getElementById('toggle');

chrome.storage.local.get({ enabled: true }, (result) => {
  toggle.checked = result.enabled !== false;
});

toggle.addEventListener('change', () => {
  chrome.storage.local.set({ enabled: toggle.checked });
});

document.getElementById('reload').addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id != null) {
      await chrome.tabs.reload(tab.id);
      window.close();
    }
  } catch {
    // Some internal pages refuse reloads; nothing to do.
  }
});
