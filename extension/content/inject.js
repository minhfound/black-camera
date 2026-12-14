// Runs in the page's own JavaScript world at document_start, before the site's
// scripts, so call sites pick up the patched camera API.
(() => {
  'use strict';

  const FLAG = 'data-blackcam';
  const WIDTH = 1280;
  const HEIGHT = 720;
  const FPS = 30;

  if (window.__blackCameraPatched) return;
  window.__blackCameraPatched = true;

  const devices = navigator.mediaDevices;
  if (!devices || typeof devices.getUserMedia !== 'function') return;

  const nativeGetUserMedia = devices.getUserMedia.bind(devices);

  const isEnabled = () => document.documentElement.getAttribute(FLAG) !== '0';

  function createBlackTrack() {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    const ctx = canvas.getContext('2d', { alpha: false });
    const paint = () => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    };
    paint();

    const stream = canvas.captureStream(FPS);
    const track = stream.getVideoTracks()[0];
    if (!track) return null;

    // Some players stall on one frame; keep painting so the track stays live.
    const timer = setInterval(paint, Math.round(1000 / FPS));
    track.addEventListener('ended', () => clearInterval(timer), { once: true });

    try {
      Object.defineProperty(track, 'label', {
        configurable: true,
        get: () => 'Black Camera',
      });
    } catch {
      // Label is cosmetic; continue either way.
    }

    const readSettings = track.getSettings.bind(track);
    track.getSettings = () => ({
      ...readSettings(),
      width: WIDTH,
      height: HEIGHT,
      frameRate: FPS,
      deviceId: 'black-camera',
      facingMode: 'user',
    });

    return track;
  }

  devices.getUserMedia = async function getUserMedia(constraints) {
    if (!isEnabled()) return nativeGetUserMedia(constraints);

    const requested = constraints || {};
    // Audio-only requests (e.g. voice capture) stay on the real microphone.
    if (requested.video === undefined || requested.video === false) {
      return nativeGetUserMedia(constraints);
    }

    try {
      const output = new MediaStream();
      const track = createBlackTrack();
      if (!track) throw new Error('black track unavailable');
      output.addTrack(track);

      // Pass microphones through when the site asked for audio too.
      if (requested.audio) {
        try {
          const audioStream = await nativeGetUserMedia({ audio: requested.audio, video: false });
          for (const audioTrack of audioStream.getAudioTracks()) {
            output.addTrack(audioTrack);
          }
        } catch {
          // No microphone or it was denied; still deliver the video track.
        }
      }

      return output;
    } catch {
      // Fail closed: never fall back to the real camera by accident.
      throw new DOMException('Black camera could not start.', 'NotReadableError');
    }
  };
})();
