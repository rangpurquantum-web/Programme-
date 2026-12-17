'use client';
import { useState } from 'react';

const ACTS: { name: string; act: string; arg?: number }[] = [
  { name: 'Cam 1', act: 'cam', arg: 1 },
  { name: 'Cam 2', act: 'cam', arg: 2 },
  { name: 'Cam 3', act: 'cam', arg: 3 },
  { name: 'ক্যামেরা বন্ধ', act: 'cam', arg: 0 },
  { name: 'পরের স্লাইড ▸', act: 'next' },
  { name: '◂ আগের স্লাইড', act: 'prev' },
  { name: 'Blackout (চালু/বন্ধ)', act: 'blackout' },
  { name: 'অডিও বন্ধ', act: 'stopAudio' },
  { name: 'ভিডিও বন্ধ', act: 'stopVideo' },
];

// Adds an action button to the tags (camera, next slide, blackout...). It works like any tag:
// tap it, put it in a section, drag it, copy it, use it in a schedule.
export default function ActionAdd({ onAdd }: { onAdd: (tag: any) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="b s" style={{ width: '100%', marginBottom: 10 }} onClick={() => setOpen(true)}>⚡ অ্যাকশন বাটন যোগ করুন (ক্যামেরা, স্লাইড…)</button>
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 55, background: 'rgba(0,0,0,.7)', display: 'flex', alignItems: 'flex-end' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxHeight: '75vh', overflow: 'auto', background: '#141b34', color: '#fff', borderRadius: '18px 18px 0 0', padding: 16, boxSizing: 'border-box' }}>
            <b>কোন বাটন যোগ করবেন?</b>
            {ACTS.map((a, i) => (
              <button
                key={i}
                onClick={() => { onAdd({ name: a.name, look: 'act', act: a.act, arg: a.arg ?? 0, sec: '', cid: Date.now() + i }); setOpen(false); }}
                style={{ display: 'block', width: '100%', marginTop: 8, padding: 14, fontSize: 16, borderRadius: 12, border: 0, background: '#1b2340', color: '#fff' }}
              >{a.name}</button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
