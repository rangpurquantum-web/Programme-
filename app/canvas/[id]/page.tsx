'use client';
import { useEffect, useRef, useState } from 'react';
import { uploadToCloudinary } from '@/lib/cloudinaryUpload';

type El = { id: number; type: string; x: number; y: number; w: number; h: number; src?: string; text?: string; color?: string; bg?: string; size?: number; anim?: string; delay?: number; loop?: boolean };
const ANIMS: [string, string][] = [['', 'অ্যানিমেশন নেই'], ['fade', 'ফেড'], ['left', 'বাম থেকে'], ['right', 'ডান থেকে'], ['up', 'নিচ থেকে'], ['zoom', 'জুম']];
const KEY = '@keyframes fade{from{opacity:0}}@keyframes left{from{opacity:0;translate:-60vw 0}}@keyframes right{from{opacity:0;translate:60vw 0}}@keyframes up{from{opacity:0;translate:0 60vh}}@keyframes zoom{from{opacity:0;scale:.3}}';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

function build(els: El[]) {
  const body = els.map((e) => {
    const st = `position:absolute;left:${e.x}%;top:${e.y}%;width:${e.w}%;height:${e.h}%;` + (e.anim ? `animation:${e.anim} .8s ease-out ${e.delay || 0}s both;` : '');
    if (e.type === 'text') return `<div style="${st}display:flex;align-items:center;justify-content:center;text-align:center;white-space:pre-wrap;font-family:'Hind Siliguri',sans-serif;font-weight:700;font-size:${e.size}vw;color:${e.color};background:${e.bg || 'transparent'};border-radius:1vw">${esc(e.text || '')}</div>`;
    if (e.type === 'image') return `<img src="${esc(e.src!)}" style="${st}object-fit:contain">`;
    const loop = e.loop ? ' loop' : '';
    if (e.type === 'video') return `<video src="${esc(e.src!)}" autoplay muted playsinline${loop} style="${st}object-fit:contain"></video>`;
    return `<audio src="${esc(e.src!)}" autoplay muted${loop}></audio>`;
  }).join('');
  // the screen asks for sound; preview windows stay silent
  const sound = `<script>addEventListener('message',function(m){if(!m.data||!m.data.pfSound)return;document.querySelectorAll('video,audio').forEach(function(v){v.muted=false;v.play().catch(function(){v.muted=true;v.play()})})})</script>`;
  const data = btoa(encodeURIComponent(JSON.stringify(els)));
  return `<!--PFC:${data}--><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}${KEY}</style>${body}${sound}`;
}
const parse = (code: string): El[] | null => {
  const m = /<!--PFC:([^-]+)-->/.exec(code || '');
  try { return m ? JSON.parse(decodeURIComponent(atob(m[1]))) : null; } catch { return null; }
};

export default function Canvas({ params }: { params: { id: string } }) {
  const [els, setEls] = useState<El[]>([]);
  const [sel, setSel] = useState(0);
  const [lib, setLib] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [edit, setEdit] = useState(-1);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [guide, setGuide] = useState({ v: false, h: false });
  const history = useRef<El[][]>([]);
  const board = useRef<HTMLDivElement>(null);
  const url = `/api/programs/${params.id}`;
  const cur = els.find((e) => e.id === sel);

  const loadLib = () => fetch('/api/media', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).then(setLib).catch(() => {});
  useEffect(() => {
    loadLib();
    fetch(url, { cache: 'no-store' }).then((r) => r.json()).then((p) => setTags(p.ui?.lowerList || [])).catch(() => {});
  }, [url]);

  const keep = () => { history.current = [...history.current.slice(-40), els]; };
  const change = (next: El[]) => { keep(); setEls(next); };
  const set = (patch: Partial<El>) => change(els.map((e) => (e.id === sel ? { ...e, ...patch } : e)));
  const undo = () => { const p = history.current.pop(); if (p) setEls(p); };
  const remove = () => { change(els.filter((e) => e.id !== sel)); setSel(0); };
  const copy = () => { if (!cur) return; const id = Date.now(); change([...els, { ...cur, id, x: cur.x + 3, y: cur.y + 3 }]); setSel(id); };
  const layer = (top: boolean) => { if (!cur) return; const rest = els.filter((e) => e.id !== sel); change(top ? [...rest, cur] : [cur, ...rest]); };

  function add(type: string, src?: string, x = 30, y = 30) {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    const base: El = type === 'text' ? { id, type, x, y, w: 40, h: 14, text: 'এখানে লিখুন', color: '#ffffff', bg: '#e8710a', size: 4 } : { id, type, x, y, w: 35, h: 50, src };
    history.current.push(els);
    setEls((list) => [...list, base]);
    setSel(id);
  }
  async function upload(file?: File, x?: number, y?: number) {
    if (!file) return;
    const kind = file.type.split('/')[0];
    if (!['image', 'video', 'audio'].includes(kind)) return setMsg('শুধু ছবি, ভিডিও বা অডিও দিন');
    try {
      const u = await uploadToCloudinary(file, (n) => setMsg(`আপলোড ${n}%`));
      await fetch('/api/media', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: u, kind, name: file.name }) });
      loadLib();
      add(kind, u, x, y);
      setMsg('');
    } catch (e) { setMsg('আপলোড হয়নি: ' + (e as Error).message); }
  }
  function drop(ev: React.DragEvent) {
    ev.preventDefault();
    const r = board.current!.getBoundingClientRect();
    const x = ((ev.clientX - r.left) / r.width) * 100 - 15, y = ((ev.clientY - r.top) / r.height) * 100 - 15;
    const item = ev.dataTransfer.getData('pf');
    if (item) { const m = JSON.parse(item); add(m.kind, m.url, x, y); }
    else upload(ev.dataTransfer.files[0], x, y);
  }
  function grab(ev: React.PointerEvent, el: El, resize: boolean) {
    ev.stopPropagation();
    ev.preventDefault();
    setSel(el.id);
    keep();
    const r = board.current!.getBoundingClientRect();
    const sx = ev.clientX, sy = ev.clientY;
    const move = (m: PointerEvent) => {
      const dx = ((m.clientX - sx) / r.width) * 100, dy = ((m.clientY - sy) / r.height) * 100;
      let next: Partial<El>;
      if (resize) next = { w: Math.max(4, el.w + dx), h: Math.max(4, el.h + dy) };
      else {
        let x = el.x + dx, y = el.y + dy;
        const v = Math.abs(x + el.w / 2 - 50) < 1.2, h = Math.abs(y + el.h / 2 - 50) < 1.5;
        if (v) x = 50 - el.w / 2;
        if (h) y = 50 - el.h / 2;
        setGuide({ v, h });
        next = { x, y };
      }
      setEls((list) => list.map((e) => (e.id === el.id ? { ...e, ...next } : e)));
    };
    const up = () => { setGuide({ v: false, h: false }); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }
  useEffect(() => {
    const key = (k: KeyboardEvent) => {
      if ((k.target as HTMLElement).closest('input,textarea,select')) return;
      if (k.key === 'Delete' && cur) remove();
      if ((k.ctrlKey || k.metaKey) && k.key === 'z') undo();
      if ((k.ctrlKey || k.metaKey) && k.key === 'd') { k.preventDefault(); copy(); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  async function save() {
    if (!name.trim()) return setMsg('ট্যাগের নাম দিন');
    if (!els.length) return setMsg('আগে কিছু যোগ করুন');
    try {
      const p = await (await fetch(url, { cache: 'no-store' })).json();
      const list: any[] = p.ui?.lowerList || [];
      const tag = { ...(edit >= 0 ? list[edit] : {}), name: name.trim(), sub: '', details: '', look: 'code', code: build(els) };
      const next = edit >= 0 ? list.map((t, i) => (i === edit ? tag : t)) : [...list, tag];
      const r = await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ui: { lowerList: next } }) });
      if (!r.ok) return setMsg('সেভ হয়নি');
      setTags(next);
      setEdit(edit >= 0 ? edit : next.length - 1);
      setMsg('সেভ হয়েছে ✓');
    } catch { setMsg('কানেকশন নেই'); }
  }
  function open(i: number) {
    setEdit(i);
    setSel(0);
    history.current = [];
    setEls(i >= 0 ? parse(tags[i].code) || [] : []);
    setName(i >= 0 ? tags[i].name : '');
  }
  const file = (label: string, accept: string) => (
    <label className="b">+ {label}<input type="file" accept={accept} hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} /></label>
  );

  return (
    <div className="cv">
      <style>{`${KEY}.cv{position:fixed;inset:0;z-index:200;display:grid;grid-template:auto 1fr/180px 1fr 220px;background:#1e1e1e;color:#eee;font:12px "Hind Siliguri",system-ui}
.cv header{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;padding:8px;background:#2c2c2c;border-bottom:1px solid #444;align-items:center}
.cv .b,.cv select,.cv input,.cv textarea{background:#3a3a3a;color:#fff;border:1px solid #555;border-radius:4px;padding:5px 8px;font:inherit;cursor:pointer}
.cv aside{background:#2c2c2c;overflow:auto;padding:8px;display:flex;flex-direction:column;gap:8px;min-height:0}
.cv main{display:flex;align-items:center;justify-content:center;padding:16px;container-type:size;min-width:0;min-height:0}
.cv .board{position:relative;width:min(100cqw,177.7cqh);aspect-ratio:16/9;container-type:size;overflow:hidden;background:repeating-conic-gradient(#333 0 25%,#2a2a2a 0 50%) 0/24px 24px;touch-action:none}
.cv .lib{width:100%;height:80px;object-fit:contain;background:#111;cursor:grab}
@media(max-width:800px){.cv{grid-template:auto 1fr auto/1fr}.cv aside{max-height:28vh}}`}</style>
      <header>
        <a className="b" href={`/control/${params.id}`}>←</a>
        <select value={edit} onChange={(e) => open(Number(e.target.value))}>
          <option value={-1}>নতুন ট্যাগ</option>
          {tags.map((t, i) => (parse(t.code) ? <option key={i} value={i}>{t.name}</option> : null))}
        </select>
        <button className="b" onClick={() => add('text')}>+ লেখা</button>
        {file('ছবি', 'image/*')}{file('ভিডিও', 'video/*')}{file('অডিও', 'audio/*')}
        <button className="b" onClick={undo}>↶ আনডু</button>
        <input placeholder="ট্যাগের নাম" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="b" style={{ background: '#0d99ff' }} onClick={save}>সেভ</button>
        <span>{msg}</span>
      </header>
      <aside>
        <b>লাইব্রেরি (টেনে আনুন)</b>
        {lib.filter((m) => m.kind !== 'pdf').map((m) => (
          <div key={m.id} draggable onDragStart={(e) => e.dataTransfer.setData('pf', JSON.stringify(m))} onDoubleClick={() => add(m.kind, m.url)}>
            {m.kind === 'image' ? <img className="lib" src={m.url} alt="" draggable={false} /> : m.kind === 'video' ? <video className="lib" src={m.url} preload="metadata" muted /> : <div className="b">♪ {m.name}</div>}
          </div>
        ))}
      </aside>
      <main>
        <div className="board" ref={board} onDragOver={(e) => e.preventDefault()} onDrop={drop} onPointerDown={() => setSel(0)}>
          {els.map((e) => (
            <div key={e.id} onPointerDown={(ev) => grab(ev, e, false)} style={{ position: 'absolute', left: `${e.x}%`, top: `${e.y}%`, width: `${e.w}%`, height: `${e.h}%`, outline: e.id === sel ? '2px solid #0d99ff' : '1px dashed #666', cursor: 'move' }}>
              {e.type === 'text' && <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', whiteSpace: 'pre-wrap', fontWeight: 700, fontSize: `${e.size}cqw`, color: e.color, background: e.bg || 'transparent', borderRadius: '1cqw' }}>{e.text}</div>}
              {e.type === 'image' && <img src={e.src} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />}
              {e.type === 'video' && <video src={e.src} muted preload="metadata" style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />}
              {e.type === 'audio' && <div className="b">♪ অডিও</div>}
              {e.id === sel && <span onPointerDown={(ev) => grab(ev, e, true)} style={{ position: 'absolute', right: -8, bottom: -8, width: 16, height: 16, background: '#0d99ff', cursor: 'nwse-resize' }} />}
            </div>
          ))}
          {guide.v && <i style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: '#ff3ea5' }} />}
          {guide.h && <i style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 1, background: '#ff3ea5' }} />}
        </div>
      </main>
      <aside>
        {!cur ? <span>কিছু একটা বেছে নিন</span> : (
          <>
            {cur.type === 'text' && (
              <>
                <textarea rows={3} value={cur.text} onChange={(e) => set({ text: e.target.value })} />
                <label>সাইজ <input type="range" min={1} max={12} step={0.2} value={cur.size} onChange={(e) => set({ size: Number(e.target.value) })} /></label>
                <label>রং <input type="color" value={cur.color} onChange={(e) => set({ color: e.target.value })} /></label>
                <label>পেছনের রং <input type="color" value={cur.bg || '#000000'} onChange={(e) => set({ bg: e.target.value })} /></label>
                <button className="b" onClick={() => set({ bg: '' })}>পেছনের রং সরান</button>
              </>
            )}
            <select value={cur.anim || ''} onChange={(e) => set({ anim: e.target.value })}>{ANIMS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
            <label>কত সেকেন্ড পরে <input type="number" min={0} step={0.5} style={{ width: 60 }} value={cur.delay || 0} onChange={(e) => set({ delay: Number(e.target.value) })} /></label>
            {(cur.type === 'video' || cur.type === 'audio') && <label><input type="checkbox" checked={!!cur.loop} onChange={(e) => set({ loop: e.target.checked })} /> বারবার চলবে</label>}
            <button className="b" onClick={() => layer(true)}>সামনে আনুন</button>
            <button className="b" onClick={() => layer(false)}>পেছনে নিন</button>
            <button className="b" onClick={() => set({ x: 0, y: 0, w: 100, h: 100 })}>পুরো স্ক্রিন</button>
            <button className="b" onClick={copy}>কপি</button>
            <button className="b" onClick={remove}>মুছুন</button>
          </>
        )}
      </aside>
    </div>
  );
}
