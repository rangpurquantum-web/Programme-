// @ts-nocheck
'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

export function useLive(key: string, ms = 1200) {
  const [d, setD] = useState<any>(null);
  const off = useRef(0);

  const load = useCallback(async () => {
    try {
      const t0 = Date.now();
      const r = await fetch(`/api/sadakayon/live/${key}`, { cache: 'no-store' });
      if (!r.ok) throw new Error('x');
      const j = await r.json();
      off.current = j.now - (t0 + Date.now()) / 2;
      setD(j);
    } catch (e) {}
  }, [key]);

  useEffect(() => {
    load();
    const i = setInterval(load, ms);
    return () => clearInterval(i);
  }, [load, ms]);

  // এখন অডিওর কততম সেকেন্ডে থাকার কথা
  const pos = () => {
    if (!d) return 0;
    const s = d.state;
    return s.playing ? s.pos + (Date.now() + off.current - s.ts) / 1000 : s.pos;
  };

  const send = useCallback(
    async (body: any) => {
      await fetch(`/api/sadakayon/live/${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      load();
    },
    [key, load]
  );

  return { d, pos, send };
}
