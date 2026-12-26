# Black Camera

A Manifest V3 Chrome extension that hands web call sites a solid black camera
feed instead of your real webcam. Your camera is never opened, so its activity
light stays off.

Works on `discord.com`, `meet.google.com`, `teams.microsoft.com`, `zoom.us`,
Jitsi and any other site that uses the browser's standard camera API.

![Black Camera popup](docs/popup.png)

## Install

1. Open `chrome://extensions` (Chrome, Edge, Brave, Opera).
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select this folder (the one containing
   `manifest.json`).
4. Pin **Black Camera** to the toolbar.
5. Reload any call tab that was already open.

## Use

- Join a call and turn your camera on. The site receives a solid 1280x720 black
  stream.
- Click the toolbar icon to open the popup. The **Enabled** switch in the header
  toggles between the black feed and your real camera.
- The **This page** card shows whether the current tab can be covered (`Active`,
  `Off`, or `N/A` on browser-internal pages), and **Reload this tab** reloads it
  so the change applies. Turn the camera off and on again in the call instead if
  you prefer.
- Microphone audio passes through untouched. Only the video track is replaced.
- The switch applies to every `http://` and `https://` page, including iframes.
- The header shows the `minhfound` label and the M-lens camera icon.

## How it works

At `document_start` the extension patches
`navigator.mediaDevices.getUserMedia` in the page's own JavaScript world. Any
request that asks for video gets a canvas stream painted black, with spoofed
track settings so sites do not complain. Audio-only requests are left alone.

## Limits

- Browser pages only. The Discord desktop app, Zoom, Teams and Skype desktop
  clients do not load Chrome extensions.
- Chrome 111 or newer is required for `world: "MAIN"` content scripts.
- Rare capture paths (legacy `webkitGetUserMedia`, Web Workers, sandboxed
  opaque-origin iframes) are not patched; current call products use the standard
  API.
- Screen share (`getDisplayMedia`) and uploaded videos are not affected.
- The extension covers sites loaded while it is on; reload the tab after
  installing or toggling.

## Troubleshooting

**Camera shows "Could not start video source" (NotReadableError) with the
extension off.** The extension never opens the real webcam, so this is a device
problem it was hiding. Run this in the site's console to find a working device:

```js
const cams = (await navigator.mediaDevices.enumerateDevices())
  .filter(d => d.kind === 'videoinput');
for (const c of cams) {
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: c.deviceId } } });
    console.log('OK  ', c.label || c.deviceId);
    s.getTracks().forEach(t => t.stop());
  } catch (e) {
    console.log('FAIL', c.label || c.deviceId, e.name, e.message);
  }
}
```

### Duplicate camera entries (one works, one fails)

Laptops often expose the same webcam twice in Device Manager > Cameras (RGB
sensor plus an IR / Windows Hello interface, both usually named the same). One
streams, the other returns `NotReadableError`. Chrome and the site show both, and
sites usually default to the dead one - which is why the camera "stops working"
once the extension stops synthesizing a stream.

Quick fix: choose the other entry in the site's camera dropdown.

Permanent fix (keep only the working node):

1. Note which entry works in the console test, e.g. `OK a445bbee...` vs
   `FAIL 39a20b96...`. Chrome hashes device IDs per site, but they stay stable
   for that site, so they are a reliable label while you work.
2. Device Manager > Cameras: right-click the **upper** "Integrated Webcam" >
   Disable device.
3. Quit Chrome completely (check Task Manager for leftover `chrome.exe`), reopen
   the test page, and run the console check again.
   - Remaining ID prints `OK` -> you disabled the dead node. Keep it disabled.
   - Remaining ID prints `FAIL` -> you disabled the good node. Re-enable it and
     disable the **lower** node instead.
4. Confirm the site's device list now shows a single camera and it previews.

Never leave both nodes disabled - then no site sees a camera at all. Disabling
the IR node can stop Windows Hello face unlock; re-enable it if you need that.

### Other causes

- Every entry fails with `NotReadableError`: another app is holding the camera
  (Windows Camera, Discord desktop, OBS with a capture-device source, antivirus
  webcam shield, a background tab still streaming). Close them, quit Chrome
  fully, and check Settings > Privacy & security > Camera: Camera access, app
  access, and desktop-app access all on.
- `NotAllowedError`: Chrome or Windows denied the site. Use the camera icon in
  the address bar to allow it, and check `chrome://settings/content/camera`.
- `NotFoundError`: no camera visible to Chrome. Check Device Manager for errors
  and reinstall the camera driver.
- A page inside an iframe without `allow="camera"` cannot use the camera. If a
  `Permissions-Policy` warning appears in the console while the page claims
  `window.top === window`, it usually comes from an ad frame and can be ignored.
- Reload the tab after toggling the extension. The patch only exists in pages
  loaded while it was on.

## Desktop apps (Discord, Zoom, Teams clients)

Extensions cannot reach those. Use OBS with a black Color Source and **Start
Virtual Camera**, then pick **OBS Virtual Camera** as the camera in the app. That
device also appears in browsers.

## Phone calls

Chrome extensions do not run on Android or iOS. For a black camera on a phone
call, use a virtual-camera app from the store or the platform's camera privacy
cover.

## Files

- `manifest.json` - MV3 manifest at the repo root, loads the two content scripts
- `background.js` - toolbar badge reflecting the on/off switch
- `popup.html`, `popup.js` - popup UI: header `Enabled` switch, **This page**
  status card, **Reload this tab** action, hint line
- `content/bridge.js` - isolated-world state bridge (reads `chrome.storage`)
- `content/inject.js` - page-world `getUserMedia` patch
- `icons/` - toolbar icons (orange camera with `M` in the lens)

Because `manifest.json` lives in the repo root, load the repo folder itself as
the unpacked extension. If you previously loaded an `extension` subfolder, remove
that entry from `chrome://extensions` first.
