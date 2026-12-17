'use client';
import { useEffect, useRef, useState } from 'react';

export type Media = { kind: 'audio' | 'video'; name: string; url: string; dur: number };
export type Step = { tag?: any; section?: string; sectionName?: string; loop?: boolean; media?: Media; audio?: { name: string; url: string; dur: number }; mode: 'end' | 'audio' | 'time'; secs: number };

const mediaOf = (s: Step): Media | undefined => s.media || (s.audio ? { kind: 'audio', ...s.audio } : undefined);

// Runs the schedule: each step shows a tag (and plays its audio), then moves on when the
// audio ends or the time is up.
export function useSchedule(ui: any, list: any[], patch: (b: any) => any, skew: number, clearOthers: () => void, goSlide?: (x: any) => void) {
  const steps: Step[] = ui?.schedule || [];
  const [at, setAt] = useState(-1);
  const t = useRef<any>(null);
  const t2 = useRef<any>(null);
  const cur = useRef<{ tag: any | null; key: 'audio' | 'video' | null } | null>(null);
  const latest = useRef({ steps, list, ui, skew, goSlide });
  latest.current = { steps, list, ui, skew, goSlide };
  useEffect(() => () => { clearTimeout(t.current); clearTimeout(t2.current); }, []);

  function stop(hide = true) {
    clearTimeout(t.current);
    clearTimeout(t2.current);
    setAt(-1);
    if (hide && cur.current) {
      patch({ ui: { ...(cur.current.tag ? { lower: { ...cur.current.tag, on: false } } : {}), ...(cur.current.key ? { [cur.current.key]: null } : {}) } });
    }
    cur.current = null;
  }

  function play() {
    if (!latest.current.steps.length) return;
    clearOthers();
    clearTimeout(t.current);
    clearTimeout(t2.current);
    let k = 0;
    const run = () => {
      const now = latest.current;
      if (k >= now.steps.length) { stop(false); return; }
      const s = now.steps[k];
      setAt(k);
      k++;
      if (s.section) {
        // a whole section: every tag in it, one after another, for the section's seconds.
        // With audio/video: it starts with the section; mode 'end' waits for both to finish.
        const queue = now.list.filter((x: any) => x.sec === s.section);
        const dur = Math.max(1, Number((now.ui?.lowerSecs || []).find((c: any) => c.id === s.section)?.secs) || 8);
        const m = mediaOf(s);
        const key = m ? m.kind : null;
        const loop = s.loop !== false && queue.length > 0; // a section keeps running unless switched off
        let tagsDone = false;
        let mediaDone = !m || s.mode === 'time';
        const endNow = () => {
          clearTimeout(t.current);
          clearTimeout(t2.current);
          if (cur.current?.tag) patch({ ui: { lower: { ...cur.current.tag, on: false } } });
          if (key) patch({ ui: { [key]: null } });
          cur.current = null;
          run();
        };
        const finish = () => {
          if (!tagsDone || !mediaDone) return;
          clearTimeout(t2.current);
          if (key) patch({ ui: { [key]: null } });
          cur.current = null;
          run();
        };
        if (m && key) {
          const vol = typeof now.ui?.[key + 'Vol'] === 'number' ? now.ui[key + 'Vol'] : 1;
          patch({ ui: { [key]: { url: m.url, name: m.name, dur: m.dur, playing: true, off: 0, at: Date.now() + now.skew, vol, n: Date.now(), loop: false } } });
          if (s.mode !== 'time' && m.dur > 0) t2.current = setTimeout(() => { mediaDone = true; if (loop) endNow(); else finish(); }, (m.dur + 1.5) * 1000);
          else mediaDone = true;
        }
        let q = 0;
        const next = () => {
          if (q >= queue.length) {
            if (loop) q = 0;
            else { tagsDone = true; cur.current = { tag: null, key }; finish(); return; }
          }
          const tg = queue[q++];
          cur.current = { tag: tg, key };
          if ((tg.look === 'slide' || tg.look === 'act') && now.goSlide) now.goSlide(tg);
          else patch({ ui: { lower: { ...tg, on: true, n: Date.now() } } });
          t.current = setTimeout(() => {
            patch({ ui: { lower: { ...tg, on: false } } });
            cur.current = { tag: null, key };
            t.current = setTimeout(next, 800);
          }, dur * 1000);
        };
        next();
        return;
      }
      const tag = s.tag ? now.list.find((x: any) => x.name === s.tag.name && (x.sub || '') === (s.tag.sub || '')) || s.tag : null; // null = media only, no tag
      const m = mediaOf(s);
      const key = m ? m.kind : null;
      const vol = key && typeof now.ui?.[key + 'Vol'] === 'number' ? now.ui[key + 'Vol'] : 1;
      cur.current = { tag, key };
      patch({
        ui: {
          ...(tag && tag.look !== 'slide' && tag.look !== 'act' ? { lower: { ...tag, on: true, n: Date.now() } } : {}),
          ...(m && key ? { [key]: { url: m.url, name: m.name, dur: m.dur, playing: true, off: 0, at: Date.now() + now.skew, vol, n: Date.now(), loop: false } } : {}),
        },
      });
      if (tag && (tag.look === 'slide' || tag.look === 'act') && now.goSlide) now.goSlide(tag);
      const ms = (s.mode !== 'time' && m && m.dur > 0 ? m.dur + 1.5 : Math.max(1, s.secs || 8)) * 1000;
      t.current = setTimeout(() => {
        patch({ ui: { ...(tag ? { lower: { ...tag, on: false } } : {}), ...(key ? { [key]: null } : {}) } });
        cur.current = null;
        t.current = setTimeout(run, 800);
      }, ms);
    };
    run();
  }

  return { steps, at, playing: at >= 0, play, stop };
}
