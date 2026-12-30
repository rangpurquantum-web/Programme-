'use client';
import { useEffect, useRef, useState } from 'react';

// Plays every tag of a section one after another, each for the section's "seconds".
// A section made only of quizzes is shown all at once instead.
export function usePlaySection(list: any[], secs: any[], patch: (b: any) => any, clearOthers: () => void, goSlide?: (x: any) => void) {
  const [playSec, setPlaySec] = useState('');
  const t = useRef<any>(null);
  const cur = useRef<any>(null);
  const answered = useRef(false);
  useEffect(() => () => clearTimeout(t.current), []);

  function stopPlay(hide = true) {
    clearTimeout(t.current);
    setPlaySec('');
    if (hide && cur.current) patch({ ui: { lower: { ...cur.current, on: false } } });
    cur.current = null;
  }

  function playSection(sec: string) {
    const queue = list.filter((x) => x.sec === sec);
    const sheet = queue.length > 0 && queue.every((x) => x.look === 'quiz');
    const title = secs.find((s) => s.id === sec)?.name || 'কুইজ';
    if (playSec === sec) {
      // second press shows all answers, third press closes
      if (sheet && !answered.current && cur.current) {
        answered.current = true;
        cur.current = { ...cur.current, reveal: true };
        patch({ ui: { lower: cur.current } });
        return;
      }
      return stopPlay();
    }
    if (!queue.length) return;
    clearTimeout(t.current);
    clearOthers();
    setPlaySec(sec);
    if (sheet) {
      answered.current = false;
      cur.current = { name: title, look: 'quizset', items: queue, on: true, n: Date.now() };
      patch({ ui: { lower: cur.current } });
      return;
    }
    const dur = Math.max(1, Number(secs.find((s) => s.id === sec)?.secs) || 8);
    let k = 0;
    const step = () => {
      if (k >= queue.length) k = 0; // loop until stopped
      const x = queue[k++];
      cur.current = x;
      if (x.look === 'act' && goSlide) goSlide(x); // slide / camera buttons run their action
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
