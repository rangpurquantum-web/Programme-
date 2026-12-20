'use client';
import { useCallback, useEffect, useState } from 'react';

type M = { id: string; url: string; kind: string; name: string };

// Cloudinary links change with resizing (…/upload/w_1600,q_auto/…), so files are matched by their public id.
const keyOf = (u: string) =>
  u
    .split('?')[0]
    .replace(/^https:\/\/res\.cloudinary\.com\/[^/]+\/(?:image|video|raw)\/upload\//i, '')
    .replace(/^(?:[a-z]{1,3}_[^/]*\/)+/i, '')
    .replace(/^v\d+\//, '')
    .replace(/\.[A-Za-z0-9]+$/, '');

const dec = (x: string) => {
  try {
    return decodeURIComponent(x);
  } catch {
    return x;
  }
};

const URL_RE = /https:\/\/res\.cloudinary\.com\/[^"'\s\\)<>]+/g;

const KIND: Record<string, string> = { image: '🖼 ছবি', audio: '🎵 অডিও', video: '🎬 ভিডিও', pdf: '📄 PDF' };

function kindOfUrl(u: string): string {
  if (/\/image\/upload\//i.test(u)) return 'image';
  if (/\.(mp3|wav|m4a|aac|ogg)(\?|$)/i.test(u)) return 'audio';
  if (/\/video\/upload\//i.test(u)) return 'video';
  return 'file';
}

export default function ProgramFiles({ p }: { p: any }) {
  const [all, setAll] = useState<M[] | null>(null);
  const [filter, setFilter] = useState('');
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/media', { cache: 'no-store' });
      if (r.ok) setAll(await r.json());
      else setMsg('তালিকা আনা গেল না।');
    } catch {
      setMsg('নেট নেই।');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  // which files does THIS program use, and where?
  const ui = p?.ui || {};
  const places: [string, any][] = [
    ['ব্যাকগ্রাউন্ড', p?.background],
    ['অডিও তালিকা', ui.audioList],
    ['ভিডিও তালিকা', ui.videoList],
    ['ছবির ট্যাগ/ট্যাগ', ui.lowerList],
    ['My বাটন', ui.remoteBtns],
    ['চলছে এখন', [ui.audio, ui.video]],
    ['আগের স্লাইড', p?.items],
  ];
  const usedAt = new Map<string, Set<string>>(); // key -> places
  const urlOf = new Map<string, string>();
  for (const [label, val] of places) {
    const s = typeof val === 'string' ? val : JSON.stringify(val || '');
    for (const u of s.match(URL_RE) || []) {
      const k = keyOf(u);
      if (!usedAt.has(k)) usedAt.set(k, new Set());
      usedAt.get(k)!.add(label);
      if (!urlOf.has(k)) urlOf.set(k, u);
    }
  }
  const lib = new Map<string, M>();
  for (const m of all || []) lib.set(keyOf(m.url), m);

  const used = Array.from(usedAt.keys()).map((k) => {
    const m = lib.get(k);
    const u = m?.url || urlOf.get(k) || '';
    return { k, m, u, kind: m?.kind || kindOfUrl(u), name: m?.name || dec(k.split('/').pop() || k), where: Array.from(usedAt.get(k) || []) };
  });

  const copy = (u: string) => navigator.clipboard.writeText(u).then(() => setMsg('লিংক কপি হয়েছে'), () => setMsg('কপি হলো না'));
  async function del(m: M) {
    const inUse = usedAt.has(keyOf(m.url));
    if (!window.confirm(`"${m.name}" ক্লাউড থেকে মুছবেন?${inUse ? '\n\nএটা এই প্রোগ্রামে ব্যবহার হচ্ছে, মুছলে সেখানে আর দেখা/শোনা যাবে না।' : ''}`)) return;
    try {
      const r = await fetch(`/api/media/${m.id}`, { method: 'DELETE' });
      const j: any = await r.json().catch(() => ({}));
      if (!r.ok) setMsg(j.error || 'মোছা যায়নি।');
      else setMsg(j.cloudinary ? 'ক্লাউড থেকেও মুছে গেছে।' : 'তালিকা থেকে মুছেছে (ক্লাউডের চাবি সেট না থাকায় ক্লাউডে ফাইল থেকে গেছে)।');
      load();
    } catch {
      setMsg('মোছা যায়নি।');
    }
  }

  const thumb = (kind: string, u: string) =>
    kind === 'image' ? (
      <img src={u} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 10, flex: 'none' }} />
    ) : (
      <div style={{ width: 52, height: 52, borderRadius: 10, background: '#26304f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flex: 'none' }}>{kind === 'audio' ? '🎵' : kind === 'video' ? '🎬' : '📄'}</div>
    );

  const shown = (all || []).filter((m) => !filter || m.kind === filter);

  return (
    <>
      <div className="card">
        <h2>এই প্রোগ্রামে ব্যবহৃত ফাইল ({used.length})</h2>
        <p className="hint">ব্যাকগ্রাউন্ড, অডিও/ভিডিও তালিকা, ছবির ট্যাগ আর My বাটন দেখে বের করা। ফাইলগুলো ক্লাউডে (Cloudinary) আছে।</p>
        {all && used.length === 0 && <p className="hint">এই প্রোগ্রামে এখনো ক্লাউডের কোনো ফাইল ব্যবহার হয়নি।</p>}
        {used.map((x) => (
          <div key={x.k} style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
            {thumb(x.kind, x.u)}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.name}</div>
              <div className="hint" style={{ margin: 0 }}>{KIND[x.kind] || 'ফাইল'} · {x.where.join(', ')}</div>
            </div>
            <button className="ghost" style={{ flex: 'none' }} onClick={() => copy(x.u)}>Copy</button>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>ক্লাউডের সব ফাইল{all ? ` (${all.length})` : ''}</h2>
        <p className="hint">সব প্রোগ্রামের আপলোড এক জায়গায় জমা থাকে। যেটা ব্যবহার হচ্ছে তাতে "এই প্রোগ্রামে" লেখা থাকে।</p>
        <div className="seg" style={{ marginBottom: 12 }}>
          {[['', 'সব'], ['image', 'ছবি'], ['audio', 'অডিও'], ['video', 'ভিডিও']].map(([k, l]) => (
            <button key={k} className={`ghost ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
        {!all && !msg && <p className="hint">লোড হচ্ছে…</p>}
        {all && shown.length === 0 && <p className="hint">কোনো ফাইল নেই।</p>}
        {shown.map((m) => (
          <div key={m.id} style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
            {thumb(m.kind, m.url)}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</div>
              <div className="hint" style={{ margin: 0 }}>{KIND[m.kind] || m.kind}{usedAt.has(keyOf(m.url)) ? ' · ✓ এই প্রোগ্রামে' : ''}</div>
            </div>
            <button className="ghost" style={{ flex: 'none' }} onClick={() => copy(m.url)}>Copy</button>
            <button className="ghost" style={{ flex: 'none' }} onClick={() => del(m)} aria-label="Delete">🗑</button>
          </div>
        ))}
        {msg && <p className="hint" style={{ marginTop: 10 }}>{msg}</p>}
      </div>
    </>
  );
}
