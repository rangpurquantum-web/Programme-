'use client';
import { useEffect, useState } from 'react';
import { ITEMS, find } from './sizeItems';

export default function SizePanel({ sizes, onSave }: { sizes?: Record<string, number>; onSave: (s: Record<string, number>) => void }) {
  const [k, setK] = useState('main');
  const [v, setV] = useState(1);
  useEffect(() => { setV(sizes?.[k] ?? 1); }, [k, sizes]);

  useEffect(() => {
    const click = (e: MouseEvent) => {
      const f = document.querySelector<HTMLIFrameElement>('iframe[title="Output preview"]');
      const doc = f?.contentDocument;
      if (!f || !doc || !f.parentElement?.contains(e.target as Node)) return;
      const r = f.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * f.clientWidth;
      const y = ((e.clientY - r.top) / r.height) * f.clientHeight;
      let best = '', area = Infinity;
      ITEMS.forEach((it) => find(doc, it.k, it.sel).forEach((el) => {
        const b = el.getBoundingClientRect();
        if (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom && b.width * b.height < area) { best = it.k; area = b.width * b.height; }
      }));
      if (best) { e.stopPropagation(); setK(best); }
    };
    document.addEventListener('click', click, true);
    return () => document.removeEventListener('click', click, true);
  }, []);

  const save = (n: number) => onSave({ ...(sizes || {}), [k]: n });
  return (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center', padding: 8, color: '#ddd', fontSize: 12 }}>
      <select value={k} onChange={(e) => setK(e.target.value)} style={{ background: '#2e2e2e', color: '#eee', border: '1px solid #444', padding: 5 }}>
        {ITEMS.map((it) => <option key={it.k} value={it.k}>{it.label}</option>)}
      </select>
      <input type="range" min={0.4} max={2} step={0.05} value={v} style={{ flex: 1 }}
        onChange={(e) => setV(Number(e.target.value))}
        onPointerUp={(e) => save(Number(e.currentTarget.value))}
        onKeyUp={(e) => save(Number(e.currentTarget.value))} />
      <span>{Math.round(v * 100)}%</span>
      <button onClick={() => { setV(1); save(1); }} style={{ background: '#2e2e2e', color: '#eee', border: '1px solid #444', padding: '5px 8px' }}>Reset</button>
    </div>
  );
}
