'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import SyncBox from '../offline/SyncBox';
import PhoneQR from '@/components/PhoneQR';

type P = { _id: string; title: string; items: unknown[]; isLive: boolean };

// The first screen: every program in a list, like the recent documents screen in Word.
export default function Home() {
  const [list, setList] = useState<P[] | null>(null);
  const [title, setTitle] = useState('');
  const [local, setLocal] = useState(false);
  const [online, setOnline] = useState('');
  const [popup, setPopup] = useState<'' | 'import' | 'phone'>('');
  const [ips, setIps] = useState<string[]>([]);
  const [msg, setMsg] = useState('');

  async function load() {
    try {
      const r = await fetch('/api/programs', { cache: 'no-store' });
      if (r.ok) setList(await r.json());
      else setMsg('প্রোগ্রাম লোড হলো না');
    } catch {
      setMsg('প্রোগ্রাম লোড হলো না');
    }
  }
  async function loadOnline() {
    const r = await fetch('/api/local/sync', { cache: 'no-store' }).catch(() => null);
    if (!r?.ok) return;
    setLocal(true);
    setOnline((await r.json()).url || '');
  }
  useEffect(() => {
    load();
    loadOnline();
    fetch('/api/local/info', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j && setIps(j.ips.map((ip: string) => `http://${ip}:${j.port}`)))
      .catch(() => {});
  }, []);

  async function create() {
    if (!title.trim()) return;
    await fetch('/api/programs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }) });
    setTitle('');
    load();
  }
  async function remove(p: P) {
    if (!confirm(`"${p.title}" মুছবেন?`)) return;
    await fetch(`/api/programs/${p._id}`, { method: 'DELETE' });
    load();
  }
  // makes this program the current one, then opens the live screen
  async function present(id: string) {
    const pf = (window as any).pf;
    const win = pf ? null : window.open('about:blank', 'pf-display');
    const r = await fetch(`/api/programs/${id}/main`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ on: true }) });
    if (!r.ok) {
      win?.close();
      setMsg('প্রেজেন্ট চালু হলো না');
      return;
    }
    if (pf) pf.open('display');
    else if (win) win.location.href = '/';
    load();
  }
  async function setMain(id: string, on: boolean) {
    const r = await fetch('/api/programs/' + id + '/main', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ on }) });
    if (!r.ok) setMsg('চলতি করা গেল না');
    load();
  }
  const closePopup = () => {
    setPopup('');
    load();
    loadOnline();
  };

  const btn = { padding: '10px 14px', borderRadius: 10, border: 0, background: '#26304f', color: '#e6ebff', fontSize: 15, cursor: 'pointer', textDecoration: 'none', fontFamily: 'inherit' };
  const main = { ...btn, background: '#4a46e0', fontWeight: 600 };

  return (
    <main style={{ minHeight: '100vh', background: '#0b1020', color: '#e6ebff', fontFamily: '"Hind Siliguri",system-ui,sans-serif', padding: 16, boxSizing: 'border-box' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <header style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end', marginBottom: 16 }}>
          {local && <button style={main} onClick={() => setPopup('import')}>ইম্পোর্ট / সিঙ্ক</button>}
          {local && <button style={btn} onClick={() => (online ? window.open(online + '/home', '_blank') : setPopup('import'))}>অনলাইনে যান</button>}
          {local && <button style={btn} onClick={() => setPopup('phone')}>ফোন</button>}
        </header>

        <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
          <input value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && create()} placeholder="নতুন প্রোগ্রামের নাম" style={{ flex: 1, minWidth: 0, padding: 12, borderRadius: 10, border: '1px solid #26304f', background: '#121a35', color: '#e6ebff', fontSize: 16 }} />
          <button style={main} onClick={create}>নতুন</button>
        </div>

        {msg && <p style={{ color: '#ffb4b4' }}>{msg}</p>}
        {list === null && !msg && <p style={{ color: '#8b95b8' }}>লোড হচ্ছে…</p>}
        {list?.length === 0 && <p style={{ color: '#8b95b8' }}>কোনো প্রোগ্রাম নেই। উপরে নাম লিখে বানান, অথবা ইম্পোর্ট করুন।</p>}

        {list?.map((p) => (
          <div key={p._id} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', background: '#121a35', borderRadius: 14, padding: 14, marginBottom: 10 }}>
            <div style={{ marginRight: 'auto', minWidth: 180 }}>
              <div style={{ fontSize: 18, fontWeight: 600 }}>{p.title}</div>
              <small style={{ color: '#8b95b8' }}>{p.items.length}টি স্লাইড</small>
            </div>
            <button style={main} onClick={() => present(p._id)}>প্রেজেন্ট</button>
            <button style={p.isLive ? { ...btn, background: '#b7791f' } : btn} onClick={() => setMain(p._id, !p.isLive)}>{p.isLive ? 'চলতি' : 'চলতি করুন'}</button>
            <Link style={btn} href={`/control/${p._id}`}>Editor</Link>
            <Link style={btn} href={`/program/${p._id}`}>অ্যাডমিন</Link>
            <button style={{ ...btn, background: 'transparent' }} aria-label="মুছুন" onClick={() => remove(p)}>মুছুন</button>
          </div>
        ))}
      </div>

      {popup && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 100 }}>
          <div style={{ width: '100%', maxWidth: 480, maxHeight: '90vh', overflow: 'auto', background: '#0b1020', border: '1px solid #26304f', borderRadius: 16, padding: 16 }}>
            <div style={{ textAlign: 'right' }}><button style={btn} onClick={closePopup}>বন্ধ</button></div>
            {popup === 'import' ? (
              <SyncBox />
            ) : (
              <PhoneQR ips={ips} />
            )}
          </div>
        </div>
      )}
    </main>
  );
}
