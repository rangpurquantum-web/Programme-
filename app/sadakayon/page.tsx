'use client';
// @ts-nocheck
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { css } from '@/lib/sadakayon/style';

export default function Home() {
  const router = useRouter();
  const [list, setList] = useState<any[]>([]);
  const [name, setName] = useState('');

  const load = async () => setList(await (await fetch('/api/sadakayon/programs')).json());
  useEffect(() => {
    load();
  }, []);

  const create = async (copyFrom?: number) => {
    const n = copyFrom ? prompt('নতুন প্রোগ্রামের নাম') : name;
    if (copyFrom && !n) return;
    const r = await fetch('/api/sadakayon/programs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: n, copyFrom }),
    });
    const j = await r.json();
    router.push(`/sadakayon/edit/${j.id}`);
  };

  const del = async (id: number) => {
    if (!confirm('মুছে ফেলবেন?')) return;
    await fetch(`/api/sadakayon/programs/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="wrap">
      <style>{css}</style>
      <h1>সাদাকায়ন</h1>
      <div className="card">
        <b>নতুন প্রোগ্রাম</b>
        <input placeholder="প্রোগ্রামের নাম (যেমন: সাদাকায়ন, ২৩ অক্টোবর)" value={name} onChange={(e) => setName(e.target.value)} />
        <button onClick={() => create()}>তৈরি করুন</button>
        <Link className="btn g" href="/sadakayon/templates">টেমপ্লেট</Link>
      </div>
      {list.map((p) => (
        <div className="card" key={p.id}>
          <b>{p.name}</b>
          <div className="row">
            <Link className="btn" href={`/sadakayon/edit/${p.id}`}>সম্পাদনা</Link>
            <Link className="btn g" href={`/sadakayon/c/${p.ckey}`}>কন্ট্রোলার</Link>
            <Link className="btn g" href={`/sadakayon/d/${p.dkey}`}>ডিসপ্লে</Link>
            <button className="g" onClick={() => create(p.id)}>কপি করে নতুন</button>
            <button className="g" onClick={() => del(p.id)}>🗑</button>
          </div>
        </div>
      ))}
    </div>
  );
}
