'use client';
import { useEffect, useRef, useState } from 'react';
import { walk, type Box } from './sizeItems';

export default function SizePanel({ sizes, onSave }: { sizes?: Record<string, number>; onSave: (s: Record<string, number>) => void }) {
  const [k, setK] = useState('');
  const [v, setV] = useState(1);
  const [base, setBase] = useState('');
  const picked = useRef<any>(null);
  const all = useRef(sizes);
  all.current = sizes;
  const [guide, setGuide] = useState<{ x?: number; y?: number }>({});
  const dragged = useRef(false);

  const preview = () => document.querySelector<HTMLIFrameElement>('iframe[title="Output preview"]');
  const boxOf = (key: string) => {
    const doc = preview()?.contentDocument;
    let box: Box | null = null;
    if (doc) walk(doc, (_, nk, b) => { if (nk === key) box = b; });
    return box as Box | null;
  };
  const place = (key: string, x: number, y: number) => {
    if (picked.current) picked.current.style.translate = `${x}vw ${y}vh`;
    onSave({ ...(all.current || {}), ['x|' + key]: Math.round(x * 100) / 100, ['y|' + key]: Math.round(y * 100) / 100 });
  };
  // align the picked item to the screen: 0 = start (4% margin), 1 = middle, 2 = end
  const align = (axis: 'x' | 'y', to: number) => {
    const f = preview(), b = boxOf(k);
    if (!f || !b) return;
    const full = axis === 'x' ? f.clientWidth : f.clientHeight;
    const size = axis === 'x' ? b.width : b.height;
    const start = axis === 'x' ? b.left : b.top;
    const goal = [full * 0.04, (full - size) / 2, full * 0.96 - size][to];
    const cur = { x: all.current?.['x|' + k] ?? 0, y: all.current?.['y|' + k] ?? 0 };
    cur[axis] += ((goal - start) / full) * 100;
    place(k, cur.x, cur.y);
  };

  useEffect(() => {
    let drag: any = null;
    const down = (e: PointerEvent) => {
      dragged.current = false;
      const f = preview();
      const doc = f?.contentDocument;
      if (!f || !doc || !f.parentElement?.contains(e.target as Node)) return;
      f.parentElement.style.touchAction = 'none';
      const r = f.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * f.clientWidth;
      const y = ((e.clientY - r.top) / r.height) * f.clientHeight;
      let el: any = null, key = '', box: any = null, area = Infinity;
      walk(doc, (n, nk, b) => {
        const a = b.width * b.height;
        if (a > 0 && a < area && x >= b.left && x <= b.left + b.width && y >= b.top && y <= b.top + b.height) { el = n; key = nk; box = b; area = a; }
      });
      if (!el) return;
      const ox = all.current?.['x|' + key] ?? 0, oy = all.current?.['y|' + key] ?? 0;
      drag = { el, key, r, ox, oy, x: ox, y: oy, sx: e.clientX, sy: e.clientY,
        cx: ((box.left + box.width / 2) / f.clientWidth) * 100, cy: ((box.top + box.height / 2) / f.clientHeight) * 100 };
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      if (!dragged.current && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return;
      dragged.current = true;
      let dx = ((e.clientX - drag.sx) / drag.r.width) * 100;
      let dy = ((e.clientY - drag.sy) / drag.r.height) * 100;
      // snap to the middle of the screen
      const midX = Math.abs(drag.cx + dx - 50) < 1.5, midY = Math.abs(drag.cy + dy - 50) < 1.5;
      if (midX) dx = 50 - drag.cx;
      if (midY) dy = 50 - drag.cy;
      setGuide({ x: midX ? drag.r.left + drag.r.width / 2 : undefined, y: midY ? drag.r.top + drag.r.height / 2 : undefined });
      drag.x = drag.ox + dx;
      drag.y = drag.oy + dy;
      const win: any = preview()?.contentWindow;
      if (win) win.__pfDrag = true;
      if (drag.el.style.display !== 'block' && drag.el.ownerDocument.defaultView.getComputedStyle(drag.el).display === 'inline') drag.el.style.display = 'inline-block';
      drag.el.style.translate = `${drag.x}vw ${drag.y}vh`;
    };
    const up = () => {
      if (drag && dragged.current) {
        picked.current = drag.el;
        setK(drag.key);
        setV(all.current?.[drag.key] ?? 1);
        place(drag.key, drag.x, drag.y);
        const win: any = preview()?.contentWindow;
        setTimeout(() => { if (win) win.__pfDrag = false; }, 1500);
      }
      drag = null;
      setGuide({});
    };
    const click = (e: MouseEvent) => {
      if (dragged.current) { dragged.current = false; e.stopPropagation(); return; }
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
    const events: [string, any][] = [['click', click], ['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]];
    events.forEach(([n, h]) => document.addEventListener(n, h, true));
    return () => events.forEach(([n, h]) => document.removeEventListener(n, h, true));
  }, []);

  const save = (n: number) => onSave({ ...(all.current || {}), [k]: n });
  const btn = { background: '#2e2e2e', color: '#eee', border: '1px solid #444', padding: '5px 8px' };
  if (!k && !guide.x && !guide.y) return <div style={{ padding: 8, color: '#aaa', fontSize: 12 }}>সাইজ বদলাতে প্রিভিউর কোনো লেখা বা ছবিতে ক্লিক করুন, সরাতে টেনে নিন।</div>;
  return (
    <div style={{ padding: 8, color: '#ddd', fontSize: 12 }}>
      {guide.x !== undefined && <div style={{ position: 'fixed', left: guide.x, top: 0, bottom: 0, width: 1, background: '#ff3ea5', zIndex: 999, pointerEvents: 'none' }} />}
      {guide.y !== undefined && <div style={{ position: 'fixed', top: guide.y, left: 0, right: 0, height: 1, background: '#ff3ea5', zIndex: 999, pointerEvents: 'none' }} />}
      <div>{k.slice(2, 40)} : {Math.round(Number(base.slice(1)) * v)}px {base[0] === 'w' ? '(চওড়া)' : '(ফন্ট)'}</div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="range" min={0.3} max={3} step={0.05} value={v} style={{ flex: 1 }}
          onChange={(e) => { const n = Number(e.target.value); setV(n); if (picked.current) picked.current.style.scale = String(n); }}
          onPointerUp={(e) => save(Number(e.currentTarget.value))}
          onKeyUp={(e) => save(Number(e.currentTarget.value))} />
        <span>{Math.round(v * 100)}%</span>
        <button style={btn} onClick={() => { setV(1); save(1); }}>Reset</button>
      </div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
        {([['বামে', 'x', 0], ['মাঝে ↔', 'x', 1], ['ডানে', 'x', 2], ['উপরে', 'y', 0], ['মাঝে ↕', 'y', 1], ['নিচে', 'y', 2]] as const).map(([t, a, n]) => (
          <button key={t} style={btn} onClick={() => align(a, n)}>{t}</button>
        ))}
        <button style={btn} onClick={() => place(k, 0, 0)}>আগের জায়গা</button>
      </div>
    </div>
  );
}
