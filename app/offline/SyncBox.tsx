'use client';
import { useEffect, useState } from 'react';

export default function SyncBox() {
  const [url, setUrl] = useState('');
  const [key, setKey] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [force, setForce] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [edit, setEdit] = useState(false);

  useEffect(() => {
    fetch('/api/local/sync', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j) return;
        setUrl(j.url);
        setHasKey(j.hasKey);
      })
      .catch(() => {});
  }, []);

  async function run(direction: 'pull' | 'push') {
    setBusy(true);
    setResult(null);
    try {
      const r = await fetch('/api/local/sync', { method: 'POST', body: JSON.stringify({ direction, url, key, force }) });
      const j = await r.json();
      setResult(j);
      if (r.ok) {
        setHasKey(true);
        setEdit(false);
        setForce(false);
      }
    } catch {
      setResult({ error: 'সিঙ্ক হলো না' });
    }
    setBusy(false);
  }

  const input = { width: '100%', boxSizing: 'border-box' as const, padding: 12, marginBottom: 8, borderRadius: 10, border: '1px solid #26304f', background: '#121a35', color: '#e6ebff', fontSize: 15 };
  const btn = { flex: 1, padding: 14, borderRadius: 12, border: 0, background: busy ? '#26304f' : '#1f7a5c', color: '#fff', fontSize: 16, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' };

  return (
    <section>
      <h2 style={{ fontSize: 18, margin: '26px 0 8px' }}>🔄 অনলাইনের সাথে সিঙ্ক</h2>
      {hasKey && !edit ? (
        <p style={{ color: '#8b95b8', wordBreak: 'break-all' }}>
          {url} <button style={{ background: 'none', border: 0, color: '#9db0ff', cursor: 'pointer' }} onClick={() => setEdit(true)}>বদলান</button>
        </p>
      ) : (
        <>
          <input style={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://আপনার-সাইট.vercel.app" />
          <input style={input} type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={hasKey ? 'সিঙ্ক কী সেভ করা আছে' : 'সিঙ্ক কী'} />
        </>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <button style={btn} disabled={busy} onClick={() => run('pull')}>⬇ অনলাইন থেকে আনুন</button>
        <button style={btn} disabled={busy} onClick={() => run('push')}>⬆ অনলাইনে পাঠান</button>
      </div>
      <label style={{ display: 'block', marginTop: 8, color: '#8b95b8', fontSize: 14 }}>
        <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} /> জোর করে বদলান (যেদিকে পাঠাচ্ছেন সেদিকের লেখা মুছে নতুনটা বসবে)
      </label>
      {busy && <p style={{ color: '#8b95b8' }}>সিঙ্ক হচ্ছে… বড় ফাইল থাকলে সময় লাগবে।</p>}
      {result?.error && <p style={{ color: '#ffb4b4' }}>{result.error}</p>}
      {result && !result.error && (
        <div style={{ fontSize: 14, lineHeight: 1.6 }}>
          <p style={{ color: '#7be0a0' }}>নতুন {result.added}টি, বদলেছে {result.updated}টি</p>
          {result.conflicts.length > 0 && <p style={{ color: '#ffd27a' }}>দুই দিকে আলাদা বলে ধরা হয়নি: {result.conflicts.join(', ')}</p>}
          {result.errors.length > 0 && <p style={{ color: '#ffb4b4' }}>হয়নি: {result.errors.join(' | ')}</p>}
        </div>
      )}
    </section>
  );
}
