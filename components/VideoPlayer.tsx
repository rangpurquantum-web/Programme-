'use client';
import { useEffect, useRef, useState } from 'react';
import { canBoost, setVolume } from '@/lib/boost';

export type V = { url: string; name?: string; dur?: number; playing: boolean; off: number; at: number; vol: number; n: number; loop?: boolean };

export default function VideoPlayer({ v, skew, on, onActive, fsBtn, list }: { list?: string[]; v?: V | null; skew: number; on: boolean; onActive?: (b: boolean) => void; fsBtn?: boolean }) {
  const vids = useRef(new Map<string, HTMLVideoElement>());
  // Windows software: every listed video is loaded in advance, so it starts the moment it is chosen
  const urls = Array.from(new Set([...(process.env.NEXT_PUBLIC_LOCAL_MODE === '1' ? list || [] : []), ...(v?.url ? [v.url] : [])])).filter(Boolean);
  const box = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  const muteOnly = useRef(false); // browser refused to start with sound
  const seen = useRef('');        // video already on screen
  const seekAt = useRef(0);
  const started = useRef('');

  function goFs() {
    const d: any = document;
    const p: any = box.current?.closest('.player');
    if (!p) return;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen)?.call(d);
    else (p.requestFullscreen || p.webkitRequestFullscreen)?.call(p);
  }

  useEffect(() => {
    const e = v?.url ? vids.current.get(v.url) : undefined;
    vids.current.forEach((o) => { if (o !== e && !o.paused) o.pause(); });
    const set = (b: boolean) => {
      setShow(b);
      onActive?.(b);
    };
    if (!e || !v || !v.url) {
      set(false);
      return;
    }
    const id = v.url + v.n;
    let retry = 0;
    // a newly chosen video jumps to its position at once
    if (started.current !== id && e.readyState >= 1) {
      started.current = id;
      seekAt.current = 0;
      const t = v.playing ? v.off + (Date.now() + skew - v.at) / 1000 : v.off;
      if (Math.abs(e.currentTime - t) > 0.5) e.currentTime = Math.max(0, t);
    }
    const seek = (t: number) => {
      // seeking again while it is still loading restarts the download, so wait
      if (e.seeking || Date.now() - seekAt.current < 4000) return;
      seekAt.current = Date.now();
      e.currentTime = Math.max(0, t);
    };
    const play = () => e.play().catch((err) => {
      if (err?.name === 'NotAllowedError') { muteOnly.current = true; e.muted = true; e.play().catch(() => {}); }
    });
    const tick = () => {
      if (e.error && ++retry % 6 === 0) e.load();
      // Length: the saved one, or the one the video itself reports.
      const D = v.dur || (isFinite(e.duration) ? e.duration : 0);
      const raw = v.playing ? v.off + (Date.now() + skew - v.at) / 1000 : v.off;
      const want = v.loop && D ? raw % D : raw;
      const over = !!(D && want >= D);
      e.muted = !on || muteOnly.current;
      setVolume(e, v.vol);
      if (over) {
        if (!e.paused) e.pause();
        set(false);
        return;
      }
      // Cover the screen only when a picture is really there. A video that is still loading or failed to load stays hidden.
      if (e.readyState >= 2) seen.current = id;
      set(!e.error && (e.readyState >= 2 || seen.current === id));
      if (v.playing) {
        if (Math.abs(e.currentTime - want) > 2) seek(want);
        if (e.paused) play();
      } else {
        if (!e.paused) e.pause();
        if (Math.abs(e.currentTime - want) > 0.3) e.currentTime = Math.max(0, want);
      }
    };
    tick();
    const h = setInterval(tick, 500);
    const tapped = () => { muteOnly.current = false; };
    window.addEventListener('pointerdown', tapped);
    e.addEventListener('canplay', tick);
    return () => { clearInterval(h); window.removeEventListener('pointerdown', tapped); e.removeEventListener('canplay', tick); };
  }, [v?.url, v?.playing, v?.off, v?.at, v?.vol, v?.n, v?.dur, skew, on]);

  useEffect(() => () => onActive?.(false), []);

  if (!urls.length) return null;
  return (
    <div ref={box} style={{ position: 'absolute', inset: 0, zIndex: 3, background: (v as any)?.clear ? 'transparent' : '#000', display: show ? 'block' : 'none', pointerEvents: 'none' }}>
      {urls.map((u) => (
        <video
          key={u}
          ref={(node) => { if (node) vids.current.set(u, node); else vids.current.delete(u); }}
          crossOrigin={canBoost(u) ? 'anonymous' : undefined}
          src={u}
          preload="auto"
          playsInline
          muted
          onContextMenu={(ev) => ev.preventDefault()}
          style={{ width: '100%', height: '100%', objectFit: 'contain', border: 0, display: u === v?.url ? 'block' : 'none' }}
        />
      ))}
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
