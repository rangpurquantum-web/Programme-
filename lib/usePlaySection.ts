'use client';
import { useEffect, useRef, useState } from 'react';

const esc = (s: any) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

// all questions of a section on one screen; with show=true every answer is marked together
export function quizSheet(title: string, list: any[], show: boolean) {
  const n = list.length, cols = n > 3 ? 2 : 1, rows = Math.ceil(n / cols);
  const fs = Math.max(1.1, Math.min(2.4, 8.4 / rows / (cols === 1 ? 1.2 : 1))).toFixed(2);
  const cards = list.map((q, i) => {
    const type = q.qtype || 'choice';
    let body = '';
    if (type === 'choice' || type === 'tf') {
      const opts: string[] = type === 'tf' ? ['সত্য', 'মিথ্যা'] : q.opts || [];
      const ans = Number(q.ans);
      body = opts.map((o, k) => `<span class="${show && k === ans ? 'ok' : ''}">${esc(o)}</span>`).join('');
    } else body = `<span class="${show ? 'ok' : ''}">${show ? esc(q.ans) : 'উত্তর: ?'}</span>`;
    return `<div class="q"><b>${(i + 1).toLocaleString('bn-BD')}. ${esc(q.name)}</b><p>${body}</p></div>`;
  }).join('');
  return `<style>html,body{margin:0;height:100%;overflow:hidden;font-family:'Hind Siliguri',sans-serif}
.w{box-sizing:border-box;height:100%;display:flex;flex-direction:column;gap:1.5vh;padding:4vh 4vw;background:rgba(10,20,45,.94);color:#fff}
h1{margin:0;text-align:center;font-size:3vw;color:#ffc44d}
.g{flex:1;display:grid;grid-template-columns:repeat(${cols},1fr);grid-auto-rows:1fr;gap:1.5vh 1.5vw;min-height:0}
.q{display:flex;flex-direction:column;justify-content:center;gap:.6vh;padding:0 1.5vw;border-radius:1vw;background:rgba(255,255,255,.1);font-size:${fs}vw}
p{margin:0;display:flex;flex-wrap:wrap;gap:.8vw}
span{padding:.2vw 1.2vw;border-radius:99px;border:2px solid rgba(255,255,255,.35)}
.ok{background:#17a34a;border-color:#17a34a;font-weight:700}</style>
<div class="w"><h1>${esc(title)}</h1><div class="g">${cards}</div></div>`;
}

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
        cur.current = { ...cur.current, reveal: true, code: quizSheet(title, queue, true) };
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
      cur.current = { name: title, look: 'code', code: quizSheet(title, queue, false), on: true, n: Date.now() };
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
