'use client';
import { useEffect, useRef, useState } from 'react';

export type RMedia = { kind: 'audio' | 'video'; name: string; url: string; dur: number };
export type RStep = {
  tags: { name: string; sub?: string }[];
  media?: RMedia;
  ticker?: boolean;
  mode: 'hold' | 'secs' | 'media' | 'cycle';
  secs: number;
  each: number;
  tickerText?: string;
};
export type RBtn = { id: string; name: string; steps: RStep[]; kind?: 'prev' | 'next'; at?: string; auto?: boolean; pin?: boolean };
type Ctx = { ui: any; skew: number; list: any[] };

// Runs a custom remote button: step by step, each step shows its tags (one after another if
// more than one), optionally plays audio/video and the scrolling text, then moves on.
export function useRemoteBtns(patch: (b: any) => any, getCtx: () => Ctx) {
  const [run, setRun] = useState<{ id: string; at: number } | null>(null);
  const gen = useRef(0);
  const t1 = useRef<any>(null);
  const t2 = useRef<any>(null);
  const cur = useRef<{ tag: any; key: 'audio' | 'video' | null; ticker: boolean; tickOrig: any }>({ tag: null, key: null, ticker: false, tickOrig: null });
  const pat = useRef(patch);
  pat.current = patch;
  const ctx = useRef(getCtx);
  ctx.current = getCtx;
  const clear = () => {
    clearTimeout(t1.current);
    clearTimeout(t2.current);
  };
  useEffect(
    () => () => {
      gen.current++;
      clear();
    },
    []
  );

  const running = !!run;
  useEffect(() => {
    if (!running) return;
    let lock: any = null;
    (async () => {
      try {
        lock = await (navigator as any).wakeLock?.request('screen');
      } catch {}
    })();
    return () => {
      try {
        lock?.release();
      } catch {}
    };
  }, [running]);

  // Stops the timers only (nothing is sent to the screen).
  function halt() {
    gen.current++;
    clear();
    setRun(null);
  }

  // Ends the run: its scrolling text always ends too; tag and media are hidden when hide is true.
  function stop(hide = true) {
    halt();
    const c = cur.current;
    const u: any = {};
    if (c.ticker) {
      const tk = ctx.current().ui?.ticker;
      u.ticker = { ...(c.tickOrig || tk || {}), on: false };
    }
    if (hide) {
      if (c.tag) u.lower = { ...c.tag, on: false };
      if (c.key) u[c.key] = null;
    }
    if (Object.keys(u).length) pat.current({ ui: u });
    cur.current = { tag: null, key: null, ticker: false, tickOrig: null };
  }

  function start(btn: RBtn) {
    const steps = btn.steps || [];
    if (!steps.length) return;
    halt();
    const g = gen.current;

    const exec = (k: number) => {
      if (g !== gen.current) return;
      if (k >= steps.length) {
        stop(true);
        return;
      }
      setRun({ id: btn.id, at: k });
      const { ui, skew, list } = ctx.current();
      const s = steps[k];
      const tags = (s.tags || [])
        .map((r) => list.find((x: any) => x.name === r.name && (x.sub || '') === (r.sub || '')))
        .filter(Boolean) as any[];
      const m = s.media;
      const each = Math.max(2, Number(s.each) || 8);
      const total = Math.max(1, Number(s.secs) || 8);
      const u: any = {};
      let ended = false;
      let ti = 0;

      if (m) {
        const vol = typeof ui?.[m.kind + 'Vol'] === 'number' ? ui[m.kind + 'Vol'] : 1;
        u[m.kind] = { url: m.url, name: m.name, dur: m.dur, playing: true, off: 0, at: Date.now() + skew, vol, n: Date.now(), loop: false };
        cur.current.key = m.kind;
      }
      const txt = (s.tickerText || '').trim() || ui?.ticker?.text || '';
      if (s.ticker && txt) {
        if (!cur.current.ticker) cur.current.tickOrig = ui?.ticker || null;
        u.ticker = { ...(ui?.ticker || {}), text: txt, on: true };
        cur.current.ticker = true;
      } else if (!s.ticker && cur.current.ticker) {
        u.ticker = { ...(cur.current.tickOrig || ui?.ticker || {}), on: false };
        cur.current.ticker = false;
      }
      if (tags.length) {
        u.lower = { ...tags[0], on: true, n: Date.now() };
        cur.current.tag = tags[0];
        ti = 1;
      } else if (cur.current.tag) {
        u.lower = { ...cur.current.tag, on: false };
        cur.current.tag = null;
      }
      if (Object.keys(u).length) pat.current({ ui: u });

      const advance = () => {
        if (ended || g !== gen.current) return;
        ended = true;
        clear();
        const nx = steps[k + 1];
        const v: any = {};
        if (cur.current.tag && !(nx && (nx.tags || []).length)) {
          v.lower = { ...cur.current.tag, on: false };
          cur.current.tag = null;
        }
        if (s.mode === 'media' && m) {
          v[m.kind] = null;
          if (cur.current.key === m.kind) cur.current.key = null;
        }
        if (Object.keys(v).length) pat.current({ ui: v });
        t1.current = setTimeout(() => exec(k + 1), 300);
      };

      const holdTag = tags.length === 1 && s.mode !== 'cycle';
      const nextTag = () => {
        if (ended || g !== gen.current || !tags.length) return;
        if (ti >= tags.length) {
          if (s.mode === 'cycle') {
            advance();
            return;
          }
          ti = 0;
        }
        const tg = tags[ti++];
        cur.current.tag = tg;
        pat.current({ ui: { lower: { ...tg, on: true, n: Date.now() } } });
        arm();
      };
      const arm = () => {
        if (holdTag || !tags.length) return;
        t1.current = setTimeout(() => {
          if (ended || g !== gen.current) return;
          if (cur.current.tag) pat.current({ ui: { lower: { ...cur.current.tag, on: false } } });
          cur.current.tag = null;
          t1.current = setTimeout(nextTag, 800);
        }, each * 1000);
      };
      arm();

      if (s.mode === 'secs') t2.current = setTimeout(advance, total * 1000);
      else if (s.mode === 'media') t2.current = setTimeout(advance, (m && m.dur > 0 ? m.dur + 1.5 : total) * 1000);
      else if (s.mode === 'cycle' && !tags.length) t2.current = setTimeout(advance, total * 1000);
    };
    exec(0);
  }

  return { run, start, stop };
}
