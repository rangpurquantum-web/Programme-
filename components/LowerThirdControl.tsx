'use client';
import { useEffect, useRef, useState } from 'react';

type Pre = { name: string; sub: string };

export default function LowerThirdControl({ ui, save }: { ui: any; save: (patch: any) => any }) {
  const [name, setName] = useState('');
  const [sub, setSub] = useState('');
  const [secs, setSecs] = useState(8);
  const timer = useRef<any>(null);
  const l = ui?.lower;
  const list: Pre[] = ui?.lowerList || [];

  useEffect(() => () => clearTimeout(timer.current), []);

  function hide(n?: string, s?: string) {
    clearTimeout(timer.current);
    save({ ui: { lower: { name: n ?? l?.name ?? '', sub: s ?? l?.sub ?? '', on: false, n: l?.n ?? 0 } } });
  }

  function show(n: string, s: string) {
    const a = n.trim();
    const b = s.trim();
    if (!a) return;
    clearTimeout(timer.current);
    save({ ui: { lower: { name: a, sub: b, on: true, n: Date.now() } } });
    if (secs > 0) timer.current = setTimeout(() => hide(a, b), secs * 1000);
  }

  function addPre() {
    if (!name.trim()) return;
    save({ ui: { lowerList: [...list, { name: name.trim(), sub: sub.trim() }] } });
  }

  function delPre(i: number) {
    save({ ui: { lowerList: list.filter((_, k) => k !== i) } });
  }

  return (
    <>
      <h2>Name tag</h2>
      <p className="sub">Slides in over the live screen, then slides out.</p>
      <div className="row"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name or program" /></div>
      <div className="row"><input value={sub} onChange={(e) => setSub(e.target.value)} placeholder="Title, date or topic" /></div>
      <div className="row">
        <button onClick={() => show(name, sub)}>Show</button>
        <button className="ghost" onClick={() => hide()}>Hide</button>
        <button className="ghost" onClick={addPre}>Save to list</button>
      </div>
      <div className="row">
        <span className="sub">Auto hide:</span>
        <select value={secs} onChange={(e) => setSecs(Number(e.target.value))}>
          <option value={0}>Manual</option>
          <option value={5}>5 sec</option>
          <option value={8}>8 sec</option>
          <option value={12}>12 sec</option>
        </select>
      </div>
      {l?.on && <p className="sub">Showing: {l.name}</p>}
      {list.map((p, i) => (
        <div className="row" key={i}>
          <button onClick={() => show(p.name, p.sub)}>{p.name}</button>
          <button className="ghost" onClick={() => delPre(i)}>✕</button>
        </div>
      ))}
    </>
  );
}
