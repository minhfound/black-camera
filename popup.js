const toggle = document.getElementById('toggle');
const badge = document.getElementById('badge');
const pageBar = document.getElementById('pageBar');
const reloadBtn = document.getElementById('reload');
const footerText = document.getElementById('footerText');
const footerDot = document.getElementById('footerDot');

const state = {
  enabled: true,
  supported: false,
  tabId: null,
};

function render() {
  const { enabled, supported } = state;
  toggle.checked = enabled;

  if (!supported) {
    badge.textContent = 'N/A';
    badge.classList.remove('on');
    pageBar.textContent = "Can't use this page";
    pageBar.classList.remove('on');
    reloadBtn.disabled = true;
    footerText.textContent = 'Not available on this page';
    footerDot.classList.remove('on');
    return;
  }

  badge.textContent = enabled ? 'Active' : 'Off';
  badge.classList.toggle('on', enabled);
  pageBar.textContent = enabled
    ? 'Camera feed replaced with black'
    : 'Using your real camera';
  pageBar.classList.toggle('on', enabled);
  reloadBtn.disabled = false;
  footerText.textContent = enabled ? 'Active on this page' : 'Extension is off';
  footerDot.classList.toggle('on', enabled);
}

chrome.storage.local.get({ enabled: true }, (result) => {
  state.enabled = result.enabled !== false;
  render();
});

chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  if (tab) {
    state.tabId = tab.id;
    state.supported = /^https?:\/\//i.test(tab.url || '');
  }
  render();
});

toggle.addEventListener('change', () => {
  state.enabled = toggle.checked;
  chrome.storage.local.set({ enabled: state.enabled });
  render();
});

reloadBtn.addEventListener('click', async () => {
  if (!state.supported || state.tabId == null) return;
  try {
    await chrome.tabs.reload(state.tabId);
    window.close();
  } catch {
    // Some pages refuse reloads; leave the popup open.
  }
});
