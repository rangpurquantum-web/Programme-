'use client';
import { useEffect, useRef, useState } from 'react';

export type Media = { kind: 'audio' | 'video'; name: string; url: string; dur: number };
export type Step = { tag: any; media?: Media; audio?: { name: string; url: string; dur: number }; mode: 'end' | 'audio' | 'time'; secs: number };

const mediaOf = (s: Step): Media | undefined => s.media || (s.audio ? { kind: 'audio', ...s.audio } : undefined);

// Runs the schedule: each step shows a tag (and plays its audio), then moves on when the
// audio ends or the time is up.
export function useSchedule(ui: any, list: any[], patch: (b: any) => any, skew: number, clearOthers: () => void) {
  const steps: Step[] = ui?.schedule || [];
  const [at, setAt] = useState(-1);
  const t = useRef<any>(null);
  const cur = useRef<{ tag: any; key: 'audio' | 'video' | null } | null>(null);
  const latest = useRef({ steps, list, ui, skew });
  latest.current = { steps, list, ui, skew };
  useEffect(() => () => clearTimeout(t.current), []);

  function stop(hide = true) {
    clearTimeout(t.current);
    setAt(-1);
    if (hide && cur.current) {
      patch({ ui: { lower: { ...cur.current.tag, on: false }, ...(cur.current.key ? { [cur.current.key]: null } : {}) } });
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
      const m = mediaOf(s);
      const key = m ? m.kind : null;
      const vol = key && typeof now.ui?.[key + 'Vol'] === 'number' ? now.ui[key + 'Vol'] : 1;
      cur.current = { tag, key };
      patch({
        ui: {
          lower: { ...tag, on: true, n: Date.now() },
          ...(m && key ? { [key]: { url: m.url, name: m.name, dur: m.dur, playing: true, off: 0, at: Date.now() + now.skew, vol, n: Date.now(), loop: false } } : {}),
        },
      });
      const ms = (s.mode !== 'time' && m && m.dur > 0 ? m.dur + 1.5 : Math.max(1, s.secs || 8)) * 1000;
      t.current = setTimeout(() => {
        patch({ ui: { lower: { ...tag, on: false }, ...(key ? { [key]: null } : {}) } });
        cur.current = null;
        t.current = setTimeout(run, 800);
      }, ms);
    };
    run();
  }

  return { steps, at, playing: at >= 0, play, stop };
}
