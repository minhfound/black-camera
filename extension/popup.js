const state = document.getElementById('state');
const status = document.getElementById('status');
const toggle = document.getElementById('toggle');

function render(enabled) {
  toggle.checked = enabled;
  state.textContent = enabled ? 'On' : 'Off';
  status.textContent = enabled
    ? 'Sites receive a solid black camera stream.'
    : 'Sites use your real camera.';
}

chrome.storage.local.get({ enabled: true }, (result) => {
  render(result.enabled !== false);
});

toggle.addEventListener('change', () => {
  const enabled = toggle.checked;
  chrome.storage.local.set({ enabled });
  render(enabled);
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
