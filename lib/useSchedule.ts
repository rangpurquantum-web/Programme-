'use client';
import { useEffect, useRef, useState } from 'react';

export type Step = { tag: any; audio?: { name: string; url: string; dur: number }; mode: 'audio' | 'time'; secs: number };

// Runs the schedule: each step shows a tag (and plays its audio), then moves on when the
// audio ends or the time is up.
export function useSchedule(ui: any, list: any[], patch: (b: any) => any, skew: number, clearOthers: () => void) {
  const steps: Step[] = ui?.schedule || [];
  const [at, setAt] = useState(-1);
  const t = useRef<any>(null);
  const cur = useRef<{ tag: any; audio: boolean } | null>(null);
  const latest = useRef({ steps, list, ui, skew });
  latest.current = { steps, list, ui, skew };
  useEffect(() => () => clearTimeout(t.current), []);

  function stop(hide = true) {
    clearTimeout(t.current);
    setAt(-1);
    if (hide && cur.current) {
      patch({ ui: { lower: { ...cur.current.tag, on: false }, ...(cur.current.audio ? { audio: null } : {}) } });
    }
    cur.current = null;
  }

  function play() {
    if (!latest.current.steps.length) return;
    clearOthers();
    clearTimeout(t.current);
    let k = 0;
    const run = () => {
      const now = latest.current;
      if (k >= now.steps.length) { stop(false); return; }
      const s = now.steps[k];
      setAt(k);
      k++;
      const tag = now.list.find((x: any) => x.name === s.tag.name && (x.sub || '') === (s.tag.sub || '')) || s.tag;
      const vol = typeof now.ui?.audioVol === 'number' ? now.ui.audioVol : 1;
      cur.current = { tag, audio: !!s.audio };
      patch({
        ui: {
          lower: { ...tag, on: true, n: Date.now() },
          ...(s.audio ? { audio: { url: s.audio.url, name: s.audio.name, dur: s.audio.dur, playing: true, off: 0, at: Date.now() + now.skew, vol, n: Date.now(), loop: false } } : {}),
        },
      });
      const ms = (s.mode === 'audio' && s.audio ? s.audio.dur + 1.5 : Math.max(1, s.secs || 8)) * 1000;
      t.current = setTimeout(() => {
        patch({ ui: { lower: { ...tag, on: false }, ...(s.audio ? { audio: null } : {}) } });
        cur.current = null;
        t.current = setTimeout(run, 800);
      }, ms);
    };
    run();
  }

  return { steps, at, playing: at >= 0, play, stop };
}
