'use client';
import { useEffect, useRef, useState } from 'react';
import { walk } from './sizeItems';

export default function SizePanel({ sizes, onSave }: { sizes?: Record<string, number>; onSave: (s: Record<string, number>) => void }) {
  const [k, setK] = useState('');
  const [v, setV] = useState(1);
  const [base, setBase] = useState('');
  const picked = useRef<any>(null);
  const all = useRef(sizes);
  all.current = sizes;

  useEffect(() => {
    const click = (e: MouseEvent) => {
      const f = document.querySelector<HTMLIFrameElement>('iframe[title="Output preview"]');
      const doc = f?.contentDocument;
      if (!f || !doc || !f.parentElement?.contains(e.target as Node)) return;
      const r = f.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * f.clientWidth;
      const y = ((e.clientY - r.top) / r.height) * f.clientHeight;
      let el: any = null, key = '', area = Infinity;
      walk(doc, (n, nk, b) => {
        const a = b.width * b.height;
        if (a > 0 && a < area && x >= b.left && x <= b.left + b.width && y >= b.top && y <= b.top + b.height) { el = n; key = nk; area = a; }
      });
      if (!el) return;
      e.stopPropagation();
      if (picked.current) picked.current.style.outline = '';
      picked.current = el;
      el.style.outline = '4px dashed #4c8dff';
      setK(key);
      setV(all.current?.[key] ?? 1);
      const css = el.ownerDocument.defaultView.getComputedStyle(el);
      setBase(el.tagName === 'IMG' ? 'w' + el.offsetWidth : 'f' + parseFloat(css.fontSize));
    };
    document.addEventListener('click', click, true);
    return () => document.removeEventListener('click', click, true);
  }, []);

  const save = (n: number) => onSave({ ...(all.current || {}), [k]: n });
  const btn = { background: '#2e2e2e', color: '#eee', border: '1px solid #444', padding: '5px 8px' };
  if (!k) return <div style={{ padding: 8, color: '#aaa', fontSize: 12 }}>সাইজ বদলাতে প্রিভিউর কোনো লেখা বা ছবিতে ক্লিক করুন।</div>;
  return (
    <div style={{ padding: 8, color: '#ddd', fontSize: 12 }}>
      <div>{k.slice(2, 40)} : {Math.round(Number(base.slice(1)) * v)}px {base[0] === 'w' ? '(চওড়া)' : '(ফন্ট)'}</div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="range" min={0.3} max={3} step={0.05} value={v} style={{ flex: 1 }}
          onChange={(e) => { const n = Number(e.target.value); setV(n); if (picked.current) picked.current.style.scale = String(n); }}
          onPointerUp={(e) => save(Number(e.currentTarget.value))}
          onKeyUp={(e) => save(Number(e.currentTarget.value))} />
        <span>{Math.round(v * 100)}%</span>
        <button style={btn} onClick={() => { setV(1); save(1); }}>Reset</button>
      </div>
    </div>
  );
}
