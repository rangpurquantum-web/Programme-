// Volume above 100% needs Web Audio. Only Cloudinary files allow it (CORS).
export const canBoost = (url: string) => url.includes('res.cloudinary.com');

let ctx: AudioContext | null = null;
const gains = new WeakMap<HTMLMediaElement, GainNode>();

export function setVolume(e: HTMLMediaElement, v?: number) {
  const vol = Math.max(0, Math.min(3, typeof v === 'number' ? v : 1));
  let g = gains.get(e);
  // Route through Web Audio as soon as it is possible (not only above 100%), so the
  // video is never interrupted later when the volume goes up.
  if (!g && e.crossOrigin === 'anonymous') {
    try {
      ctx = ctx || new AudioContext();
      if (ctx.state === 'running') {
        g = ctx.createGain();
        ctx.createMediaElementSource(e).connect(g);
        g.connect(ctx.destination);
        gains.set(e, g);
      } else ctx.resume().catch(() => {});
    } catch {}
  }
  if (g) {
    g.gain.value = vol;
    e.volume = 1;
  } else e.volume = Math.min(1, vol);
}

// Browsers unlock audio only after a tap or key press on the screen that plays it.
if (typeof window !== 'undefined') {
  const unlock = () => { ctx = ctx || new AudioContext(); ctx.resume().catch(() => {}); };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}
