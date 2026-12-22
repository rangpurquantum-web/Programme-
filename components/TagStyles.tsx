'use client';
import { useEffect, useState } from 'react';
import { EXAMPLE, fillStyle } from '@/lib/tagStyle';

const SAMPLE = { name: 'আলোচনার বিষয়', sub: 'বক্তার নাম', post: 'পদবি', details: 'বিস্তারিত লেখা', c1: '#C58B18', c2: '#222222' };

// Admin panel: add your own tag styles.
export default function TagStyles() {
  const [list, setList] = useState<{ id: string; name: string; code: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');

  async function load() {
    const r = await fetch('/api/tag-styles', { cache: 'no-store' }).catch(() => null);
    if (r?.ok) setList(await r.json());
  }
  useEffect(() => {
    load();
  }, []);

  const edit = (s?: { id: string; name: string; code: string }) => {
    setId(s?.id || '');
    setName(s?.name || '');
    setCode(s?.code || '');
    setMsg('');
    setOpen(true);
  };
  async function save() {
    const r = await fetch('/api/tag-styles', { method: 'POST', body: JSON.stringify({ id, name, code }) });
    if (!r.ok) {
      setMsg((await r.json().catch(() => ({}))).error || 'সেভ হলো না');
      return;
    }
    setOpen(false);
    load();
  }
  async function remove(s: { id: string; name: string }) {
    if (!confirm(`"${s.name}" স্টাইল মুছবেন?`)) return;
    await fetch('/api/tag-styles?id=' + s.id, { method: 'DELETE' });
    load();
  }

  const field = { width: '100%', boxSizing: 'border-box' as const, padding: 10, marginBottom: 8, fontSize: 15 };

  return (
    <section style={{ marginTop: 24 }}>
      <h2 style={{ fontSize: 18 }}>🎨 ট্যাগ স্টাইল</h2>
      {list.map((s) => (
        <div key={s.id} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
          <span style={{ marginRight: 'auto' }}>{s.name}</span>
          <button className="ghost" onClick={() => edit(s)}>বদলান</button>
          <button className="ghost" onClick={() => remove(s)}>মুছুন</button>
        </div>
      ))}
      {!open ? (
        <button onClick={() => edit()}>＋ নতুন স্টাইল</button>
      ) : (
        <div>
          <input style={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="স্টাইলের নাম" />
          <textarea style={{ ...field, fontFamily: 'monospace', fontSize: 13 }} rows={10} value={code} onChange={(e) => setCode(e.target.value)} placeholder="HTML/CSS/JS কোড পেস্ট করুন" />
          <p style={{ fontSize: 13, opacity: 0.75 }}>যেখানে লেখা বদলাবে সেখানে দিন: {'{{name}} {{sub}} {{post}} {{details}} {{c1}} {{c2}}'}</p>
          {code && (
            <iframe title="Web" sandbox="allow-scripts" srcDoc={`<style>html,body{margin:0;height:100%;overflow:hidden;background:#1b2340}</style>${fillStyle(code, SAMPLE)}<link rel="stylesheet" href="/fonts/fonts.css">`} style={{ width: '100%', aspectRatio: '16/9', border: 0, borderRadius: 10 }} />
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            <button onClick={save}>সেভ</button>
            {!code && <button className="ghost" onClick={() => setCode(EXAMPLE)}>উদাহরণ বসান</button>}
            <button className="ghost" onClick={() => setOpen(false)}>বাতিল</button>
          </div>
          {msg && <p style={{ color: '#ff9aa8' }}>{msg}</p>}
        </div>
      )}
    </section>
  );
}
