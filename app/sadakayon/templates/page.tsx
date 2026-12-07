// @ts-nocheck
'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { css } from '@/lib/sadakayon/style';

export default function Templates() {
  const [list, setList] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [html, setHtml] = useState('');

  const load = async () => setList(await (await fetch('/api/sadakayon/templates')).json());
  useEffect(() => {
    load();
  }, []);

  const add = async () => {
    if (!html.trim()) return;
    await fetch('/api/sadakayon/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, html }),
    });
    setName('');
    setHtml('');
    load();
  };
  const del = async (id: number) => {
    if (!confirm('মুছে ফেলবেন?')) return;
    await fetch(`/api/sadakayon/templates?id=${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="wrap">
      <style>{css}</style>
      <Link href="/sadakayon">← ফিরে যান</Link>
      <h2>স্লাইড টেমপ্লেট</h2>
      <p>কোডের যেখানে বদলাতে চান সেখানে <code>{'{{মেডিটেশনের নাম}}'}</code> এভাবে লিখুন।</p>
      <div className="card">
        <input placeholder="টেমপ্লেটের নাম" value={name} onChange={(e) => setName(e.target.value)} />
        <textarea style={{ minHeight: 220 }} placeholder="পুরো HTML/CSS কোড পেস্ট করুন" value={html} onChange={(e) => setHtml(e.target.value)} />
        <button onClick={add}>সেভ করুন</button>
      </div>
      {list.map((t) => (
        <div className="card" key={t.id}>
          <b>{t.name}</b> <button className="g" onClick={() => del(t.id)}>🗑</button>
        </div>
      ))}
    </div>
  );
}
