'use client';
import { useState } from 'react';

export default function WebTab() {
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const go = () => {
    const t = text.trim();
    if (t) setUrl(/^https?:\/\//i.test(t) ? t : 'https://' + t);
  };
  const box = { width: '100%', boxSizing: 'border-box' as const, padding: 12, fontSize: 16, borderRadius: 10, border: '1px solid #2a3560', background: '#0b1020', color: '#fff', marginBottom: 8 };
  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="ওয়েবসাইটের ঠিকানা" style={box} />
      <button className="b s" style={{ width: '100%', marginBottom: 8 }} onClick={go}>খুলুন</button>
      {url && (
        <>
          <a href={url} target="_blank" rel="noreferrer" style={{ display: 'block', color: '#f5c04a', marginBottom: 8 }}>পেজ না এলে এখানে চেপে ব্রাউজারে খুলুন</a>
          <iframe src={url} title="Web" allow="autoplay; encrypted-media" sandbox="allow-scripts allow-same-origin allow-forms allow-popups" style={{ width: '100%', height: '65vh', border: 0, borderRadius: 12, background: '#fff' }} />
        </>
      )}
    </>
  );
}
