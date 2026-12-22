'use client';
import { useEffect, useState } from 'react';
import SyncBox from './SyncBox';

// Launcher for the offline PC version: open the screens, and show the link a phone can use on the same Wi-Fi.
export default function Offline() {
  const [info, setInfo] = useState<{ ips: string[]; port: number; data: string } | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/local/info', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then(setInfo)
      .catch(() => {});
  }, []);

  const pf: any = typeof window !== 'undefined' ? (window as any).pf : null;
  const open = (w: string) => {
    if (pf?.open) pf.open(w);
    else setMsg('এটা অ্যাপের ভেতরে খুললে বাটন কাজ করবে।');
  };
  const copy = (t: string) => navigator.clipboard.writeText(t).then(() => setMsg('কপি হয়েছে'), () => setMsg('কপি হলো না'));

  const btn = { display: 'block', width: '100%', boxSizing: 'border-box' as const, padding: '16px 18px', marginBottom: 12, borderRadius: 14, border: 0, background: '#4a46e0', color: '#fff', fontSize: 19, fontWeight: 600, cursor: 'pointer', textAlign: 'left' as const, textDecoration: 'none', fontFamily: 'inherit' };
  const ghost = { ...btn, background: '#1b2547', color: '#c9d4ff' };
  const base = info?.ips.length ? info.ips.map((ip) => `http://${ip}:${info.port}`) : [];

  return (
    <main style={{ minHeight: '100vh', background: '#0b1020', color: '#e6ebff', fontFamily: '"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif', display: 'flex', justifyContent: 'center', padding: 24, boxSizing: 'border-box' }}>
      <div style={{ width: '100%', maxWidth: 560 }}>
        <h1 style={{ fontSize: 28, margin: '8px 0 4px' }}>ProgramFlow <small style={{ fontSize: 15, color: '#8b95b8' }}>অফলাইন</small></h1>
        <p style={{ color: '#8b95b8', marginTop: 0 }}>ইন্টারনেট ছাড়াই চলে। সব ডেটা আর ফাইল এই পিসিতে থাকে।</p>

        <button style={btn} onClick={() => open('display')}>▶ লাইভ স্ক্রিন খুলুন<br /><small style={{ fontWeight: 400, opacity: 0.85 }}>প্রজেক্টর বা দ্বিতীয় মনিটর থাকলে সেখানে ফুলস্ক্রিনে খুলবে</small></button>
        <button style={btn} onClick={() => open('control')}>🎛 কন্ট্রোলার খুলুন</button>
        <a style={ghost} href="/admin">⚙ Admin (প্রোগ্রাম বানান, ব্যাকগ্রাউন্ড, ফাইল)</a>

        <SyncBox />

        <h2 style={{ fontSize: 18, margin: '26px 0 6px' }}>📱 ফোন থেকে কন্ট্রোল</h2>
        <p style={{ color: '#8b95b8', margin: '0 0 10px', lineHeight: 1.5 }}>ফোন আর এই পিসি একই Wi-Fi-তে (বা পিসির হটস্পটে) থাকলে ফোনের ব্রাউজারে নিচের লিংক খুলুন। ইন্টারনেট লাগবে না।</p>
        {info === null && <p style={{ color: '#8b95b8' }}>লোড হচ্ছে…</p>}
        {info && base.length === 0 && <p style={{ color: '#ffb4b4' }}>কোনো নেটওয়ার্ক পাওয়া যায়নি। পিসিকে Wi-Fi-তে যুক্ত করুন বা হটস্পট চালু করুন।</p>}
        {base.map((b) => (
          <div key={b} style={{ background: '#121a35', borderRadius: 12, padding: 12, marginBottom: 10 }}>
            <div style={{ fontSize: 17, wordBreak: 'break-all' }}>{b}/remote</div>
            <button style={{ marginTop: 8, padding: '8px 14px', borderRadius: 10, border: 0, background: '#26304f', color: '#c9d4ff', fontSize: 14, cursor: 'pointer' }} onClick={() => copy(b + '/remote')}>লিংক কপি</button>
          </div>
        ))}
        <p style={{ color: '#8b95b8', fontSize: 13, lineHeight: 1.5 }}>প্রথমবার চালালে Windows Firewall জিজ্ঞেস করবে। <b>"Private networks"</b>-এ অনুমতি দিন, নইলে ফোন ঢুকতে পারবে না।</p>
        {msg && <p style={{ color: '#7be0a0' }}>{msg}</p>}
        {info?.data && <p style={{ color: '#5d6890', fontSize: 12, wordBreak: 'break-all' }}>ডেটার জায়গা: {info.data}</p>}
      </div>
    </main>
  );
}
