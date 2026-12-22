'use client';
import { useState } from 'react';

export default function CopyTag({ secs, onPick }: { secs: { id: string; name: string }[]; onPick: (sec: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button aria-label="Duplicate tag" onClick={() => setOpen(true)} style={{ position: 'absolute', bottom: 4, left: 4, padding: '8px 12px', borderRadius: 8, border: 0, background: 'rgba(255,255,255,.15)', color: '#fff' }}>Copy</button>
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 55, background: 'rgba(0,0,0,.7)', display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ width: '100%', maxHeight: '70vh', overflow: 'auto', background: '#141b34', color: '#fff', borderRadius: '18px 18px 0 0', padding: 16 }}>
            <b>কোন সেকশনে কপি যাবে?</b>
            {[{ id: '', name: 'সেকশনের বাইরে' }, ...secs].map((s) => (
              <button key={s.id} onClick={() => { onPick(s.id); setOpen(false); }} style={{ display: 'block', width: '100%', marginTop: 8, padding: 14, fontSize: 16, borderRadius: 12, border: 0, background: '#1b2340', color: '#fff' }}>{s.name}</button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
