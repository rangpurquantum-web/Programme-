// @ts-nocheck
'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { PRESETS, uid } from '@/lib/sadakayon/presets';
import { css } from '@/lib/sadakayon/style';

function ListEditor({ f, v, set }) {
  return (
    <div>
      {v.map((it, i) => (
        <div className="card2" key={i}>
          {f.sub.map((sf) => (
            <input
              key={sf.k}
              placeholder={sf.l}
              value={it[sf.k] || ''}
              onChange={(e) => set(v.map((x, j) => (j === i ? { ...x, [sf.k]: e.target.value } : x)))}
            />
          ))}
          <button className="g" onClick={() => set(v.filter((_, j) => j !== i))}>🗑 মুছুন</button>
        </div>
      ))}
      <button className="g" onClick={() => set([...v, {}])}>+ যোগ করুন</button>
    </div>
  );
}

function Field({ f, v, set }) {
  if (f.t === 'textarea')
    return (
      <label>
        {f.l}
        <textarea value={v || ''} onChange={(e) => set(e.target.value)} />
      </label>
    );
  if (f.t === 'list')
    return (
      <div>
        <b>{f.l}</b>
        <ListEditor f={f} v={v || []} set={set} />
      </div>
    );
  return (
    <label>
      {f.l}
      <input value={v || ''} onChange={(e) => set(e.target.value)} />
    </label>
  );
}

// অডিও: মিডিয়া লাইব্রেরি (/api/media) থেকে বাছাই, অথবা লিংক পেস্ট
function AudioBox({ url, set }) {
  const [lib, setLib] = useState([]);
  useEffect(() => {
    fetch('/api/media')
      .then((r) => r.json())
      .then((j) => setLib(Array.isArray(j) ? j.filter((m) => m.kind === 'audio' || m.kind === 'video') : []))
      .catch(() => {});
  }, []);
  return (
    <div className="box">
      <b>🎧 অডিও (ঐচ্ছিক)</b>
      <select value="" onChange={(e) => e.target.value && set(e.target.value)}>
        <option value="">লাইব্রেরি থেকে বেছে নিন</option>
        {lib.map((m) => (
          <option key={m.id} value={m.url}>{m.name}</option>
        ))}
      </select>
      <input placeholder="অথবা অডিও লিংক পেস্ট করুন" value={url || ''} onChange={(e) => set(e.target.value)} />
      {url && <audio src={url} controls style={{ width: '100%' }} />}
    </div>
  );
}

const varsOf = (html) => [...new Set([...(html || '').matchAll(/\{\{\s*([^}]+?)\s*\}\}/g)].map((m) => m[1]))];

export default function Edit() {
  const { id } = useParams();
  const [name, setName] = useState('');
  const [secs, setSecs] = useState([]);
  const [keys, setKeys] = useState({});
  const [tpls, setTpls] = useState([]);
  const [msg, setMsg] = useState('');

  const loadTpls = async () => setTpls(await (await fetch('/api/sadakayon/templates')).json());

  useEffect(() => {
    (async () => {
      const p = await (await fetch(`/api/sadakayon/programs/${id}`)).json();
      setName(p.name);
      setSecs(p.sections || []);
      setKeys({ c: p.ckey, d: p.dkey });
      loadTpls();
    })();
  }, [id]);

  const upd = (i, patch) => setSecs((a) => a.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (i, d) =>
    setSecs((a) => {
      const b = [...a];
      const j = i + d;
      if (j < 0 || j >= b.length) return a;
      [b[i], b[j]] = [b[j], b[i]];
      return b;
    });

  const addSec = (v) => {
    if (!v) return;
    let s;
    if (v === 'template') s = { id: uid(), kind: 'template', title: 'টেমপ্লেট স্লাইড', enabled: true, templateId: '', vars: {}, audioUrl: '' };
    else if (v === 'custom') s = { id: uid(), kind: 'custom', title: 'কাস্টম স্লাইড', enabled: true, html: '', audioUrl: '' };
    else s = { id: uid(), kind: 'preset', preset: v, title: PRESETS[v].label, enabled: true, data: {}, audioUrl: '' };
    setSecs((a) => [...a, s]);
  };

  const save = async () => {
    setMsg('সেভ হচ্ছে…');
    const r = await fetch(`/api/sadakayon/programs/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, sections: secs }),
    });
    setMsg(r.ok ? '✅ সেভ হয়েছে' : '❌ সেভ হয়নি');
  };

  const saveAsTemplate = async (html) => {
    const n = prompt('টেমপ্লেটের নাম');
    if (!n) return;
    await fetch('/api/sadakayon/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: n, html }),
    });
    loadTpls();
    alert('টেমপ্লেট সেভ হয়েছে। "টেমপ্লেট স্লাইড" সেকশনে বেছে নিতে পারবেন।');
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const links = keys.c
    ? [
        ['কন্ট্রোলার', `${origin}/sadakayon/c/${keys.c}`],
        ['ডিসপ্লে', `${origin}/sadakayon/d/${keys.d}`],
      ]
    : [];

  return (
    <div className="wrap">
      <style>{css}</style>
      <Link href="/sadakayon">← সব প্রোগ্রাম</Link>
      <h2>প্রোগ্রাম সম্পাদনা</h2>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="প্রোগ্রামের নাম" />

      <div className="card">
        {links.map(([l, u]) => (
          <div key={l}>
            <b>{l}:</b> <a href={u} target="_blank" rel="noreferrer">{u}</a>
            <button className="g" onClick={() => navigator.clipboard.writeText(u)}>কপি</button>
          </div>
        ))}
      </div>

      {secs.map((s, i) => (
        <div className="card" key={s.id}>
          <div className="row">
            <input type="checkbox" checked={s.enabled !== false} onChange={(e) => upd(i, { enabled: e.target.checked })} />
            <input style={{ flex: 1, width: 'auto' }} value={s.title} onChange={(e) => upd(i, { title: e.target.value })} />
            <button className="g" onClick={() => move(i, -1)}>↑</button>
            <button className="g" onClick={() => move(i, 1)}>↓</button>
            <button className="g" onClick={() => setSecs((a) => a.filter((_, j) => j !== i))}>🗑</button>
          </div>
          <details>
            <summary>ফিল্ড খুলুন</summary>

            {s.kind === 'preset' &&
              PRESETS[s.preset].fields.map((f) => (
                <Field key={f.k} f={f} v={(s.data || {})[f.k]} set={(val) => upd(i, { data: { ...(s.data || {}), [f.k]: val } })} />
              ))}

            {s.kind === 'preset' && (
              <div className="box">
                <label>
                  🎨 নিজের ডিজাইন কোড (ঐচ্ছিক)
                  <textarea style={{ minHeight: 200 }} value={s.designHtml || ''} onChange={(e) => upd(i, { designHtml: e.target.value })} />
                </label>
                <div>ফিল্ডের মান বসাতে লিখুন: {[...PRESETS[s.preset].fields.map((f) => f.k), 'title'].map((k) => '{{' + k + '}}').join('  ')}</div>
              </div>
            )}

            {s.kind === 'template' && (
              <div>
                <label>
                  টেমপ্লেট বেছে নিন
                  <select value={s.templateId} onChange={(e) => upd(i, { templateId: e.target.value })}>
                    <option value="">— বেছে নিন —</option>
                    {tpls.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </label>
                {varsOf((tpls.find((t) => String(t.id) === String(s.templateId)) || {}).html).map((k) => (
                  <label key={k}>
                    {k}
                    <input value={(s.vars || {})[k] || ''} onChange={(e) => upd(i, { vars: { ...(s.vars || {}), [k]: e.target.value } })} />
                  </label>
                ))}
              </div>
            )}

            {s.kind === 'custom' && (
              <div>
                <label>
                  কাস্টম HTML/CSS কোড
                  <textarea style={{ minHeight: 220 }} value={s.html || ''} onChange={(e) => upd(i, { html: e.target.value })} />
                </label>
                <button className="g" onClick={() => saveAsTemplate(s.html || '')}>টেমপ্লেট হিসেবে সেভ করুন</button>
              </div>
            )}

            <AudioBox url={s.audioUrl} set={(u) => upd(i, { audioUrl: u })} />
          </details>
        </div>
      ))}

      <div className="card">
        <select value="" onChange={(e) => addSec(e.target.value)}>
          <option value="">+ সেকশন যোগ করুন</option>
          {Object.keys(PRESETS).map((p) => (
            <option key={p} value={p}>{PRESETS[p].label}</option>
          ))}
          <option value="template">টেমপ্লেট স্লাইড</option>
          <option value="custom">কাস্টম কোড স্লাইড</option>
        </select>
      </div>

      <button onClick={save}>সেভ করুন</button> {msg}
    </div>
  );
}
