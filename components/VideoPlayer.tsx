'use client';
import { useEffect, useRef, useState } from 'react';

export type V = { url: string; name?: string; dur?: number; playing: boolean; off: number; at: number; vol: number; n: number };

export default function VideoPlayer({ v, skew, on, onActive }: { v?: V | null; skew: number; on: boolean; onActive?: (b: boolean) => void }) {
  const el = useRef<HTMLVideoElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const e = el.current;
    const set = (b: boolean) => {
      setShow(b);
      onActive?.(b);
    };
    if (!e || !v || !v.url) {
      set(false);
      return;
    }
    const tick = () => {
      const want = v.playing ? v.off + (Date.now() + skew - v.at) / 1000 : v.off;
      const over = !!(v.dur && want >= v.dur);
      e.muted = !on;
      e.volume = Math.max(0, Math.min(1, typeof v.vol === 'number' ? v.vol : 1));
      if (over) {
        if (!e.paused) e.pause();
        set(false);
        return;
      }
      set(true);
      if (v.playing) {
        if (Math.abs(e.currentTime - want) > 1.5) e.currentTime = Math.max(0, want);
        if (e.paused) e.play().catch(() => {});
      } else {
        if (!e.paused) e.pause();
        if (Math.abs(e.currentTime - want) > 0.3) e.currentTime = Math.max(0, want);
      }
    };
    tick();
    const h = setInterval(tick, 500);
    return () => clearInterval(h);
  }, [v?.url, v?.playing, v?.off, v?.at, v?.vol, v?.n, v?.dur, skew, on]);

  useEffect(() => () => onActive?.(false), []);

  if (!v || !v.url) return null;
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 3, background: '#000', display: show ? 'block' : 'none', pointerEvents: 'none' }}>
      <video
        ref={el}
        key={v.url + v.n}
        src={v.url}
        preload="auto"
        playsInline
        muted
        onContextMenu={(e) => e.preventDefault()}
        style={{ width: '100%', height: '100%', objectFit: 'contain', border: 0 }}
      />
    </div>
  );
}
