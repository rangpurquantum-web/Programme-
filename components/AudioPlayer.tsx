'use client';
import { useEffect, useRef } from 'react';
import { canBoost, setVolume } from '@/lib/boost';

export type A = { url: string; name?: string; dur?: number; playing: boolean; off: number; at: number; vol: number; n: number; loop?: boolean };

export default function AudioPlayer({ a, skew, on }: { a?: A | null; skew: number; on: boolean }) {
  const el = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const e = el.current;
    if (!e) return;
    const tick = () => {
      if (!a || !a.url || !on) {
        e.pause();
        return;
      }
      setVolume(e, a.vol);
      const raw = a.playing ? a.off + (Date.now() + skew - a.at) / 1000 : a.off;
      const want = a.loop && a.dur ? raw % a.dur : raw;
      if (a.dur && want >= a.dur) {
        if (!e.paused) e.pause();
        return;
      }
      if (a.playing) {
        if (Math.abs(e.currentTime - want) > 1.5) e.currentTime = want;
        if (e.paused) e.play().catch(() => {});
      } else {
        if (!e.paused) e.pause();
        if (Math.abs(e.currentTime - want) > 0.3) e.currentTime = want;
      }
    };
    tick();
    const h = setInterval(tick, 700);
    return () => clearInterval(h);
  }, [a?.url, a?.playing, a?.off, a?.at, a?.vol, a?.n, a?.dur, skew, on]);

  if (!a || !a.url) return null;
  return <audio key={canBoost(a.url) ? 'b' : 'n'} crossOrigin={canBoost(a.url) ? 'anonymous' : undefined} ref={el} src={a.url} preload="auto" />;
}
