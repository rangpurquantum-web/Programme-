'use client';
import { ReactNode, useRef, useState } from 'react';

type Sec = { id: string; name: string };
type Spot = { sec: string; i: number };

export default function TagSections({ tags, secs, renderTag, onMove, onSecs, onAssign, onAdd }: {
  tags: any[];
  secs: Sec[];
  renderTag: (i: number, handle: ReactNode) => ReactNode;
  onMove: (from: number, sec: string, to: number) => void;
  onSecs: (next: Sec[]) => void;
  onAssign: (sec: string, picked: number[]) => void;
  onAdd: (sec: string) => void;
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
  const [edit, setEdit] = useState<{ id: string; name: string; picked: number[] } | null>(null);
  const open = (s: Sec) => setEdit({ id: s.id, name: s.name, picked: tags.flatMap((x, i) => (x.sec === s.id ? [i] : [])) });
  const toggle = (i: number) => setEdit((e) => e && { ...e, picked: e.picked.includes(i) ? e.picked.filter((k) => k !== i) : [...e.picked, i] });
  function done() {
    if (!edit) return;
    onSecs(secs.map((x) => (x.id === edit.id ? { ...x, name: edit.name.trim() || x.name } : x)));
    onAssign(edit.id, edit.picked);
    setEdit(null);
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
              <button style={small} aria-label="Add tag" onClick={() => onAdd(s.id)}>➕</button>
              <button style={small} onClick={() => open(s)}>✏️</button>
              <button style={small} onClick={() => remove(s)}>✕</button>
            </div>
          )}
          {s.id && edit?.id === s.id && (
            <div style={{ background: '#141b34', borderRadius: 12, padding: 10, marginBottom: 8 }}>
              <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', padding: 10, fontSize: 16, borderRadius: 8, border: '1px solid #2a3560', background: '#0b1020', color: '#fff' }} />
              {tags.map((x, i) => (
                <label key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 4px' }}>
                  <input type="checkbox" checked={edit.picked.includes(i)} onChange={() => toggle(i)} style={{ width: 20, height: 20, flex: 'none' }} />
                  <span>{x.name}{x.sub ? ` (${x.sub})` : ''}</span>
                </label>
              ))}
              <div className="g2">
                <button className="b s" onClick={() => setEdit(null)}>Cancel</button>
                <button className="b s on" onClick={done}>Save</button>
              </div>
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
