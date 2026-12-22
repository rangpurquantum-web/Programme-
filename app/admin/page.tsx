'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import TagStyles from '@/components/TagStyles';

type P = { _id: string; title: string; items: unknown[]; isLive: boolean };

export default function Home() {
  const [list, setList] = useState<P[]>([]);
  const [title, setTitle] = useState('');
  const [err, setErr] = useState('');

  async function load() {
    const r = await fetch('/api/programs', { cache: 'no-store' });
    if (r.ok) setList(await r.json());
    else setErr('Could not load programs. Check MONGODB_URI.');
  }
  useEffect(() => { load(); }, []);

  async function create() {
    if (!title.trim()) return;
    await fetch('/api/programs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }) });
    setTitle('');
    load();
  }
  async function remove(id: string) {
    if (!confirm('Delete this program?')) return;
    await fetch(`/api/programs/${id}`, { method: 'DELETE' });
    load();
  }

  const [bgs, setBgs] = useState<{ id: string; name: string; value: string }[]>([]);
  const [bgName, setBgName] = useState('');
  const [bgKind, setBgKind] = useState<'image' | 'code' | 'night'>('image');
  const [bgText, setBgText] = useState('');
  async function loadBgs() {
    try {
      const r = await fetch('/api/backgrounds', { cache: 'no-store' });
      if (r.ok) setBgs(await r.json());
    } catch {}
  }
  useEffect(() => { loadBgs(); }, []);
  async function addBg() {
    const name = bgName.trim();
    const t = bgText.trim();
    const value = bgKind === 'night' ? 'night' : bgKind === 'code' ? (t ? 'code:' + bgText : '') : t;
    if (!name || !value) { setErr('নাম আর ব্যাকগ্রাউন্ড দুটোই দিন।'); return; }
    const r = await fetch('/api/backgrounds', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, value }) });
    if (r.ok) { setBgName(''); setBgText(''); setErr(''); loadBgs(); } else setErr('সেভ হয়নি।');
  }
  async function delBg(id: string) {
    if (!confirm('এই ব্যাকগ্রাউন্ড মুছবেন?')) return;
    await fetch('/api/backgrounds?id=' + id, { method: 'DELETE' });
    loadBgs();
  }

  // চলতি প্রোগ্রাম বাছা: /remote আর /control সরাসরি এটাই খোলে
  async function setMain(id: string, on: boolean) {
    await fetch(`/api/programs/${id}/main`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ on }) });
    load();
  }

  return (
    <main className="wrap">
      <p><Link href="/home">← প্রোগ্রাম লিস্ট</Link></p>
      <h1>ProgramFlow</h1>
      <p className="sub">Plan your event program and show it live on any screen.</p>
      <div className="row">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Program name" onKeyDown={(e) => e.key === 'Enter' && create()} />
        <button onClick={create}>Create program</button>
      </div>
      {err && <p style={{ color: 'var(--live)' }}>{err}</p>}
      {list.length === 0 && !err && <div className="empty">No programs yet. Create your first one above.</div>}
      {list.map((p) => (
        <div className="item" key={p._id}>
          <div>
            <strong>{p.title}{p.isLive ? ' ⭐' : ''}</strong>
            <small>{p.isLive ? 'চলতি প্রোগ্রাম: /remote আর /control এটাই খুলবে' : 'চলতি করলে /remote আর /control এটাই খুলবে'}</small>
          </div>
          <div className="row" style={{ margin: 0 }}>
            <button className={p.isLive ? 'btn' : 'ghost'} onClick={() => setMain(p._id, !p.isLive)}>{p.isLive ? '⭐ চলতি' : '☆ চলতি করুন'}</button>
            <Link className="btn" href={`/program/${p._id}`}>Open</Link>
            <button className="ghost" onClick={() => remove(p._id)}>Delete</button>
          </div>
        </div>
      ))}

      <TagStyles />

      <h2 style={{ marginTop: 32 }}>ব্যাকগ্রাউন্ড লাইব্রেরি</h2>
      <p className="sub">এখানে সেভ করলে যেকোনো প্রোগ্রামের Look ট্যাব থেকে এক টাচে ব্যবহার করা যাবে।</p>
      <div className="row"><input value={bgName} onChange={(e) => setBgName(e.target.value)} placeholder="নাম (যেমন: তারার আকাশ)" /></div>
      <div className="row">
        <select value={bgKind} onChange={(e) => setBgKind(e.target.value as 'image' | 'code' | 'night')} style={{ width: '100%', padding: 12, fontSize: 16 }}>
          <option value="image">ছবির লিংক</option>
          <option value="code">কাস্টম কোড (HTML/CSS/JS)</option>
          <option value="night">নাইট স্কাই</option>
        </select>
      </div>
      {bgKind !== 'night' && (
        <div className="row">
          <textarea value={bgText} onChange={(e) => setBgText(e.target.value)} rows={bgKind === 'code' ? 8 : 2} placeholder={bgKind === 'code' ? '<style>...</style>' : 'https://... বা /sky.jpg'} style={{ width: '100%', boxSizing: 'border-box', fontSize: 15 }} />
        </div>
      )}
      <div className="row"><button onClick={addBg}>সেভ করুন</button></div>
      {bgs.length === 0 && <div className="empty">এখনো কোনো ব্যাকগ্রাউন্ড সেভ করা নেই।</div>}
      {bgs.map((b) => (
        <div className="item" key={b.id}>
          <div>
            <strong>{b.name}</strong>
            <small>{b.value === 'night' ? 'নাইট স্কাই' : b.value.startsWith('code:') ? 'কাস্টম কোড' : b.value}</small>
          </div>
          <div className="row" style={{ margin: 0 }}>
            <button className="ghost" onClick={() => delBg(b.id)}>Delete</button>
          </div>
        </div>
      ))}
    </main>
  );
}
