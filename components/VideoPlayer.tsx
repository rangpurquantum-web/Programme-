'use client';
import { useEffect, useRef, useState } from 'react';
import { canBoost, setVolume } from '@/lib/boost';

export type V = { url: string; name?: string; dur?: number; playing: boolean; off: number; at: number; vol: number; n: number; loop?: boolean };

export default function VideoPlayer({ v, skew, on, onActive, fsBtn }: { v?: V | null; skew: number; on: boolean; onActive?: (b: boolean) => void; fsBtn?: boolean }) {
  const el = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  function goFs() {
    const d: any = document;
    const p: any = box.current?.closest('.player');
    if (!p) return;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
    else (p.requestFullscreen || p.webkitRequestFullscreen)?.call(p);
  }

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
      // Length: the saved one, or the one the video itself reports.
      const D = v.dur || (isFinite(e.duration) ? e.duration : 0);
      const raw = v.playing ? v.off + (Date.now() + skew - v.at) / 1000 : v.off;
      const want = v.loop && D ? raw % D : raw;
      const over = !!(D && want >= D);
      e.muted = !on;
      setVolume(e, v.vol);
      if (over) {
        if (!e.paused) e.pause();
        set(false);
        return;
      }
      // Cover the screen only when a picture is really there. A video that is still loading or failed to load stays hidden.
      set(e.readyState >= 2 && !e.error);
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
    <div ref={box} style={{ position: 'absolute', inset: 0, zIndex: 3, background: (v as any).clear ? 'transparent' : '#000', display: show ? 'block' : 'none', pointerEvents: 'none' }}>
      <video
        ref={el}
        key={v.url + v.n}
        crossOrigin={canBoost(v.url) ? 'anonymous' : undefined}
        src={v.url}
        preload="auto"
        playsInline
        muted
        onContextMenu={(e) => e.preventDefault()}
        style={{ width: '100%', height: '100%', objectFit: 'contain', border: 0 }}
      />
      {fsBtn && (
        <button
          onClick={goFs}
          style={{ position: 'absolute', right: 12, bottom: 14, zIndex: 5, pointerEvents: 'auto', padding: '10px 16px', background: 'rgba(0,0,0,.75)', color: '#fff', border: '1px solid rgba(255,255,255,.4)', borderRadius: 8, cursor: 'pointer', fontSize: 15 }}
        >
          ⛶ Full screen
        </button>
      )}
    </div>
  );
}
