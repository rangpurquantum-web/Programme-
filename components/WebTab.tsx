'use client';
import { useState } from 'react';

function embedOf(u: string): string | null {
  try {
    const x = new URL(u);
    const h = x.hostname.replace(/^www\.|^m\./, '');
    let id = '';
    if (h === 'youtube.com') {
      if (x.pathname === '/watch') id = x.searchParams.get('v') || '';
      else if (/^\/(shorts|live)\//.test(x.pathname)) id = x.pathname.split('/')[2] || '';
    } else if (h === 'youtu.be') id = x.pathname.slice(1);
    if (id) return 'https://www.youtube.com/embed/' + id + '?autoplay=1';
  } catch {}
  return null;
}

export default function WebTab() {
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [direct, setDirect] = useState(false);
  const go = () => {
    const t = text.trim();
    if (t) setUrl(/^https?:\/\//i.test(t) ? t : 'https://' + t);
  };
  const emb = url ? embedOf(url) : null;
  const viaProxy = !!url && !emb && !direct;
  const src = emb || (direct ? url : '/api/proxy?url=' + encodeURIComponent(url));
  const box = { width: '100%', boxSizing: 'border-box' as const, padding: 12, fontSize: 16, borderRadius: 10, border: '1px solid #2a3560', background: '#0b1020', color: '#fff', marginBottom: 8 };
  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="ওয়েবসাইটের ঠিকানা" style={box} />
      <button className="b s" style={{ width: '100%', marginBottom: 8 }} onClick={go}>খুলুন</button>
      {url && (
        <>
          <button className="b s" style={{ width: '100%', marginBottom: 8 }} onClick={() => setDirect(!direct)}>
            {direct ? 'প্রক্সি মোডে খুলুন' : 'সরাসরি মোডে খুলুন'}
          </button>
          <a href={url} target="_blank" rel="noreferrer" style={{ display: 'block', color: '#f5c04a', marginBottom: 8 }}>পেজ না এলে এখানে চেপে ব্রাউজারে খুলুন</a>
          <iframe
            key={src}
            src={src}
            title="Web"
            allow="autoplay; encrypted-media; fullscreen"
            sandbox={viaProxy ? 'allow-scripts allow-forms allow-popups' : 'allow-scripts allow-same-origin allow-forms allow-popups'}
            style={{ width: '100%', height: '65vh', border: 0, borderRadius: 12, background: '#fff' }}
          />
        </>
      )}
    </>
  );
}
