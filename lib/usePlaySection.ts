'use client';
import { useEffect, useRef, useState } from 'react';

// Plays every tag of a section one after another, each for the section's "seconds".
export function usePlaySection(list: any[], secs: any[], patch: (b: any) => any, clearOthers: () => void, goSlide?: (x: any) => void) {
  const [playSec, setPlaySec] = useState('');
  const t = useRef<any>(null);
  const cur = useRef<any>(null);
  useEffect(() => () => clearTimeout(t.current), []);

  function stopPlay(hide = true) {
    clearTimeout(t.current);
    setPlaySec('');
    if (hide && cur.current) patch({ ui: { lower: { ...cur.current, on: false } } });
    cur.current = null;
  }

  function playSection(sec: string) {
    if (playSec === sec) return stopPlay();
    const queue = list.filter((x) => x.sec === sec);
    if (!queue.length) return;
    clearTimeout(t.current);
    clearOthers();
    const dur = Math.max(1, Number(secs.find((s) => s.id === sec)?.secs) || 8);
    setPlaySec(sec);
    let k = 0;
    const step = () => {
      if (k >= queue.length) k = 0; // loop until stopped
      const x = queue[k++];
      cur.current = x;
      if ((x.look === 'slide' || x.look === 'act') && goSlide) goSlide(x); // slide / camera buttons run their action
      else patch({ ui: { lower: { ...x, on: true, n: Date.now() } } });
      t.current = setTimeout(() => {
        patch({ ui: { lower: { ...x, on: false } } });
        cur.current = null;
        t.current = setTimeout(step, 800);
      }, dur * 1000);
    };
    step();
  }

  return { playSec, playSection, stopPlay };
}
