'use client';
import { ReactNode, useEffect, useRef, useState } from 'react';

type Sec = { id: string; name: string; secs?: number };
type Spot = { sec: string; i: number };

export default function TagSections({ tags, secs, renderTag, onMove, onSecs, onAssign, onAdd, onPlay, playing }: {
  tags: any[];
  secs: Sec[];
  renderTag: (i: number, handle: ReactNode) => ReactNode;
  onMove: (from: number, sec: string, to: number) => void;
  onSecs: (next: Sec[]) => void;
  onAssign: (sec: string, picked: number[]) => void;
  onAdd: (sec: string) => void;
  onPlay: (sec: string) => void;
  playing: string;
}) {
  const [drag, setDrag] = useState<{ kind: 'tag' | 'sec'; key: string; label: string } | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const stop = useRef<((drop: boolean) => void) | null>(null);
  const latest = useRef({ secs, onMove, onSecs });
  latest.current = { secs, onMove, onSecs };
  useEffect(() => () => stop.current?.(false), []);
  const secOf = (x: any) => (secs.some((s) => s.id === x.sec) ? x.sec : '');

  function start(e: any, kind: 'tag' | 'sec', key: string, label: string) {
    e.preventDefault();
    stop.current?.(false);
    const id = e.pointerId;
    let x = e.clientX, y = e.clientY, raf = 0;
    let spot: Spot | null = null;
    setDrag({ kind, key, label });

    // runs every frame, so scrolling continues while the finger is still
    const tick = () => {
      if (ghost.current) ghost.current.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-130%)`;
      const bar = document.querySelector('.ctl .top');
      const cover = (bar?.nextElementSibling || bar)?.getBoundingClientRect().bottom || 0;
      const top = Math.min(cover, window.innerHeight * 0.6);
      const up = top + 60 - y;
      const down = y - (window.innerHeight - 160);
      const speed = up > 0 ? -Math.min(16, up / 5) : down > 0 ? Math.min(16, down / 5) : 0;
      if (speed) window.scrollBy({ top: speed, behavior: 'instant' as ScrollBehavior });
      const el = document.elementFromPoint(x, Math.max(y, top + 2));
      const zone = el?.closest('[data-sec]') as HTMLElement | null;
      const card = el?.closest('[data-tag]') as HTMLElement | null;
      spot = zone ? { sec: zone.dataset.sec || '', i: card ? Number(card.dataset.tag) : -1 } : null;
      setOver(spot ? spot.sec : null);
      raf = requestAnimationFrame(tick);
    };

    const move = (ev: PointerEvent) => { if (ev.pointerId === id) { x = ev.clientX; y = ev.clientY; } };
    const up = (ev: PointerEvent) => { if (ev.pointerId === id) finish(true); };
    const cancel = (ev: PointerEvent) => { if (ev.pointerId === id) finish(false); };
    function finish(drop: boolean) {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      stop.current = null;
      setDrag(null);
      setOver(null);
      if (!drop || !spot) return;
      const now = latest.current;
      if (kind === 'tag') {
        if (spot.i !== Number(key)) now.onMove(Number(key), spot.sec, spot.i);
      } else if (spot.sec !== key) {
        const next = now.secs.slice();
        const from = next.findIndex((s) => s.id === key);
        const to = Math.max(0, next.findIndex((s) => s.id === spot!.sec));
        if (from < 0) return;
        next.splice(to, 0, ...next.splice(from, 1));
        now.onSecs(next);
      }
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    stop.current = finish;
    raf = requestAnimationFrame(tick);
  }

  const grip = { border: 0, borderRadius: 8, cursor: 'grab', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none', color: '#fff' } as const;

  const handle = (i: number) => (
    <button
      aria-label="Drag tag"
      onPointerDown={(e) => start(e, 'tag', String(i), tags[i].name)}
      onContextMenu={(e) => e.preventDefault()}
      style={{ ...grip, position: 'absolute', bottom: 4, right: 4, padding: '10px 14px', background: 'rgba(255,255,255,.15)' }}
    >Move</button>
  );

  function add() {
    const name = window.prompt('Section name')?.trim();
    if (name) onSecs([...secs, { id: String(Date.now()), name }]);
  }
  const [edit, setEdit] = useState<{ id: string; name: string; secs: string; picked: number[] } | null>(null);
  const open = (s: Sec) => setEdit({ id: s.id, name: s.name, secs: String(s.secs || ''), picked: tags.flatMap((x, i) => (x.sec === s.id ? [i] : [])) });
  const toggle = (i: number) => setEdit((e) => e && { ...e, picked: e.picked.includes(i) ? e.picked.filter((k) => k !== i) : [...e.picked, i] });
  function done() {
    if (!edit) return;
    onSecs(secs.map((x) => (x.id === edit.id ? { ...x, name: edit.name.trim() || x.name, secs: Number(edit.secs) > 0 ? Number(edit.secs) : undefined } : x)));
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
        <div key={s.id} data-sec={s.id} style={{ marginTop: 10, padding: 4, borderRadius: 12, outline: over === s.id ? '2px dashed #f5c04a' : 'none', opacity: drag?.kind === 'sec' && drag.key === s.id ? 0.4 : 1 }}>
          {s.id && (
            <div style={{ display: 'flex', alignItems: 'center', borderTop: '1px solid #2a3560', paddingTop: 6, marginBottom: 6 }}>
              <button aria-label="Drag section" onPointerDown={(e) => start(e, 'sec', s.id, s.name)} onContextMenu={(e) => e.preventDefault()} style={{ ...grip, padding: '10px 14px', marginRight: 8, background: 'rgba(255,255,255,.1)' }}>Move</button>
              <b style={{ flex: 1 }}>{s.name}<small style={{ opacity: 0.6, marginLeft: 8, fontWeight: 400 }}>{s.secs || 8}s</small></b>
              <span><button aria-label="Play section" onClick={() => onPlay(s.id)} style={{ ...small, fontSize: 18, color: playing === s.id ? '#f5c04a' : '#fff' }}>{playing === s.id ? 'Stop' : 'Play'}</button></span>
              <button style={small} aria-label="Add tag" onClick={() => onAdd(s.id)}>Add</button>
              <button style={small} onClick={() => open(s)}>Edit</button>
              <button style={small} onClick={() => remove(s)}>Delete</button>
            </div>
          )}
          {s.id && edit?.id === s.id && (
            <div style={{ background: '#141b34', borderRadius: 12, padding: 10, marginBottom: 8 }}>
              <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', padding: 10, fontSize: 16, borderRadius: 8, border: '1px solid #2a3560', background: '#0b1020', color: '#fff' }} />
              <label style={{ display: 'block', margin: '10px 0 2px', fontSize: 13, color: '#8b95b8' }}>প্রতিটা ট্যাগ কত সেকেন্ড থাকবে (ফাঁকা = ৮)</label>
              <input type="number" min={1} value={edit.secs} onChange={(e) => setEdit({ ...edit, secs: e.target.value })} style={{ width: '100%', boxSizing: 'border-box', padding: 10, fontSize: 16, borderRadius: 8, border: '1px solid #2a3560', background: '#0b1020', color: '#fff' }} />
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
      {drag && (
        <div ref={ghost} style={{ position: 'fixed', left: 0, top: 0, zIndex: 60, pointerEvents: 'none', maxWidth: '70vw', padding: '12px 18px', borderRadius: 12, background: '#f5c04a', color: '#111', fontWeight: 700, boxShadow: '0 10px 30px rgba(0,0,0,.5)', transform: 'translate3d(-999px,-999px,0)', willChange: 'transform' }}>{drag.label}</div>
      )}
      <div className="g1" style={{ marginTop: 10 }}>
        <button className="b s" onClick={add}>+ New section</button>
      </div>
    </>
  );
}
