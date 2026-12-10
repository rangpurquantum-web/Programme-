'use client';
import { ReactNode, useRef, useState } from 'react';

type Sec = { id: string; name: string };
type Spot = { sec: string; i: number };

export default function TagSections({ tags, secs, renderTag, onMove, onSecs }: {
  tags: any[];
  secs: Sec[];
  renderTag: (i: number, handle: ReactNode) => ReactNode;
  onMove: (from: number, sec: string, to: number) => void;
  onSecs: (next: Sec[]) => void;
}) {
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const spot = useRef<Spot | null>(null);
  const secOf = (x: any) => (secs.some((s) => s.id === x.sec) ? x.sec : '');

  function move(e: any) {
    if (drag === null) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const zone = el?.closest('[data-sec]') as HTMLElement | null;
    const card = el?.closest('[data-tag]') as HTMLElement | null;
    spot.current = zone ? { sec: zone.dataset.sec || '', i: card ? Number(card.dataset.tag) : -1 } : null;
    setOver(spot.current ? spot.current.sec : null);
    const body = e.currentTarget.closest('.body');
    const r = body.getBoundingClientRect();
    const step = e.clientY < Math.max(r.top, 0) + 50 ? -14 : e.clientY > Math.min(r.bottom, window.innerHeight) - 80 ? 14 : 0;
    if (step) { body.scrollBy(0, step); window.scrollBy(0, step); }
  }

  function end(drop: boolean) {
    const t = spot.current;
    if (drop && drag !== null && t && t.i !== drag) onMove(drag, t.sec, t.i);
    spot.current = null;
    setDrag(null);
    setOver(null);
  }

  const handle = (i: number) => (
    <button
      aria-label="Drag tag"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(i); }}
      onPointerMove={move}
      onPointerUp={() => end(true)}
      onPointerCancel={() => end(false)}
      style={{ position: 'absolute', bottom: 6, right: 6, padding: '6px 10px', borderRadius: 8, border: 0, cursor: 'grab', touchAction: 'none', userSelect: 'none', background: drag === i ? '#f5c04a' : 'rgba(255,255,255,.15)', color: '#fff' }}
    >⠿</button>
  );

  function add() {
    const name = window.prompt('Section name')?.trim();
    if (name) onSecs([...secs, { id: String(Date.now()), name }]);
  }
  function rename(s: Sec) {
    const name = window.prompt('Section name', s.name)?.trim();
    if (name) onSecs(secs.map((x) => (x.id === s.id ? { ...x, name } : x)));
  }
  function remove(s: Sec) {
    if (window.confirm(`Delete section "${s.name}"? Its tags will not be deleted.`)) onSecs(secs.filter((x) => x.id !== s.id));
  }

  const small = { border: 0, background: 'none', color: '#8b95b8', cursor: 'pointer', fontSize: 15, padding: '6px 8px' };

  return (
    <>
      {[{ id: '', name: '' }, ...secs].map((s) => (
        <div key={s.id} data-sec={s.id} style={{ marginTop: 10, padding: 4, borderRadius: 12, outline: over === s.id ? '2px dashed #f5c04a' : 'none' }}>
          {s.id && (
            <div style={{ display: 'flex', alignItems: 'center', borderTop: '1px solid #2a3560', paddingTop: 6, marginBottom: 6 }}>
              <b style={{ flex: 1 }}>{s.name}</b>
              <button style={small} onClick={() => rename(s)}>✏️</button>
              <button style={small} onClick={() => remove(s)}>✕</button>
            </div>
          )}
          <div className="g2">
            {tags.map((x, i) => (secOf(x) === s.id ? renderTag(i, handle(i)) : null))}
          </div>
          {!tags.some((x) => secOf(x) === s.id) && (s.id || drag !== null) && <p className="note">Drag a tag here</p>}
        </div>
      ))}
      <div className="g1" style={{ marginTop: 10 }}>
        <button className="b s" onClick={add}>+ New section</button>
      </div>
    </>
  );
}
