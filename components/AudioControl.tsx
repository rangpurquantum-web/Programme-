'use client';
import { useState } from 'react';
import MediaLibrary from '@/components/MediaLibrary';

type Item = { name: string; url: string };

export default function AudioControl({ ui, save, items }: { ui: any; save: (p: any) => any; items: any[] }) {
  const list: Item[] = ui?.audioList || [];
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');

  function add() {
    const u = url.trim();
    if (!u) return;
    save({ ui: { audioList: [...list, { name: name.trim() || `Audio ${list.length + 1}`, url: u }] } });
    setName('');
    setUrl('');
  }

  function del(i: number) {
    save({ ui: { audioList: list.filter((_, k) => k !== i) } });
  }

  function rename(i: number) {
    const n = prompt('New name', list[i].name);
    if (n && n.trim()) save({ ui: { audioList: list.map((x, k) => (k === i ? { ...x, name: n.trim() } : x)) } });
  }

  return (
    <>
      <h2>Audio list</h2>
      <p className="hint">Audio added here appears as buttons in the Controller (Audio tab) with play, pause, seek and volume.</p>
      <div className="row"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name (shown on the button)" /></div>
      <div className="row"><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Audio link (or pick from the library below)" /></div>
      <MediaLibrary
        slides={items as any}
        onUse={(m: any) => {
          if (m.kind !== 'audio') return;
          setUrl(m.url);
          if (!name.trim() && m.name) setName(String(m.name).replace(/\.[^.]+$/, ''));
        }}
      />
      <div className="row" style={{ marginTop: 10 }}>
        <button onClick={add}>Add to list</button>
      </div>
      {list.map((x, i) => (
        <div className="row" key={i} style={{ alignItems: 'center' }}>
          <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.name}</span>
          <button className="ghost" onClick={() => rename(i)}>Rename</button>
          <button className="ghost" onClick={() => del(i)}>✕</button>
        </div>
      ))}
    </>
  );
}
