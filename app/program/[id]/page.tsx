'use client';
import AudioControl from '@/components/AudioControl';
import VideoControl from '@/components/VideoControl';
import LowerThirdControl from "@/components/LowerThirdControl";
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { locate } from '@/lib/timeline';
import MediaLibrary from '@/components/MediaLibrary';
import CameraView from '@/components/CameraView';
import { pdfSlides } from '@/lib/pdfSlides';
import PdfImport from '@/components/PdfImport';
import CameraPanel from '@/components/CameraPanel';

type Item = { title: string; speaker?: string; text?: string; image?: string; audio?: string; video?: string; countdown?: number; duration?: number; show?: number; size?: string; font?: string; color?: string; auto?: boolean; camera?: boolean };
type Ui = { bgList?: { name: string; value: string }[]; cam?: number; blackout?: boolean; blank?: boolean; banner?: { text: string; on: boolean }; ticker?: { text: string; on: boolean } };
type P = { _id: string; title: string; items: Item[]; startAt: string | null; background: string; shownAt: string | null; serverNow: string; currentIndex: number; isLive: boolean; ui?: Ui };
type Tab = 'slides' | 'add' | 'look' | 'live' | 'camera' | 'tags' | 'audio';
type MediaKey = 'image' | 'audio' | 'video';

const D = {
  slides: 'M3 6a2 2 0 012-2h14a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V6zM8 21h8M12 17v4',
  add: 'M12 5v14M5 12h14',
  audio: 'M9 18V5l12-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM21 16a3 3 0 11-6 0 3 3 0 016 0z',
  tags: 'M20 12l-8 8-9-9V4h7l10 9zM8 8h.01',
  look: 'M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4',
  live: 'M12 12h.01M16.2 7.8a6 6 0 010 8.4M7.8 16.2a6 6 0 010-8.4M19 5a10 10 0 010 14M5 19A10 10 0 015 5',
  edit: 'M4 20h4L19 9l-4-4L4 16v4z',
  camera: 'M15 10l5-3v10l-5-3M4 6h10a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1z',
  del: 'M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
};
const Ic = ({ d }: { d: string }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

const toLocal = (s: string | null) => {
  if (!s) return '';
  const d = new Date(s);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const empty = { title: '', text: '', image: '', audio: '', video: '', countdown: '', show: '', speaker: '', size: '', font: '', color: '' };
const fill = { position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 } as const;

function uploadToCloudinary(file: File, onProgress: (n: number) => void): Promise<string> {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) return Promise.reject(new Error('Cloudinary environment variables are missing'));
  const url = `https://api.cloudinary.com/v1_1/${cloud}/auto/upload`;
  const CHUNK = 6 * 1024 * 1024;
  const total = file.size;
  const chunked = total > CHUNK;
  const uid = Date.now() + '-' + Math.random().toString(36).slice(2);

  const send = (start: number): Promise<{ secure_url?: string }> =>
    new Promise((resolve, reject) => {
      const end = chunked ? Math.min(start + CHUNK, total) : total;
      const fd = new FormData();
      fd.append('file', chunked ? file.slice(start, end) : file, file.name);
      fd.append('upload_preset', preset);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);
      if (chunked) {
        xhr.setRequestHeader('X-Unique-Upload-Id', uid);
        xhr.setRequestHeader('Content-Range', `bytes ${start}-${end - 1}/${total}`);
      }
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) onProgress(Math.min(99, Math.round(((start + e.loaded) / total) * 100)));
      };
      xhr.onload = () => {
        let res: any = null;
        try { res = JSON.parse(xhr.responseText); } catch {}
        if (xhr.status >= 200 && xhr.status < 300 && res) resolve(res);
        else reject(new Error(res?.error?.message || 'Upload failed'));
      };
      xhr.onerror = () => reject(new Error('Network error'));
      xhr.send(fd);
    });

  const sendRetry = async (start: number) => {
    let last: unknown;
    for (let i = 0; i < 3; i++) {
      try { return await send(start); } catch (e) { last = e; await new Promise((r) => setTimeout(r, 1500)); }
    }
    throw last;
  };

  return (async () => {
    let res: { secure_url?: string } = {};
    for (let start = 0; start < total; start += chunked ? CHUNK : total) res = await sendRetry(start);
    if (!res.secure_url) throw new Error('Upload did not finish');
    onProgress(100);
    return res.secure_url;
  })();
}

// Length (seconds) of an uploaded audio/video file. 0 = could not read it.
function probeMedia(url: string, kind: 'video' | 'audio'): Promise<number> {
  return new Promise((resolve) => {
    const el = document.createElement(kind);
    let done = false;
    let tm: ReturnType<typeof setTimeout> | undefined;
    const end = (n: number) => {
      if (done) return;
      done = true;
      if (tm) clearTimeout(tm);
      el.removeAttribute('src');
      el.load();
      resolve(n);
    };
    tm = setTimeout(() => end(0), 12000);
    el.preload = 'metadata';
    el.onloadedmetadata = () => end(isFinite(el.duration) ? el.duration : 0);
    el.onerror = () => end(0);
    el.src = url;
  });
}

// Length (seconds) of a YouTube video, read with a hidden player. 0 = could not read it.
function ytDuration(link: string): Promise<number> {
  const m = link.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|live\/|embed\/|shorts\/))([\w-]{11})/);
  if (!m) return Promise.resolve(0);
  const id = m[1];
  return new Promise((resolve) => {
    const w = window as any;
    let player: any;
    let box: HTMLDivElement | null = null;
    let poll: any;
    let timer: any;
    let done = false;
    const finish = (n: number) => {
      if (done) return;
      done = true;
      clearInterval(poll);
      clearTimeout(timer);
      try { player?.destroy(); } catch {}
      box?.remove();
      resolve(n);
    };
    timer = setTimeout(() => finish(0), 12000);
    const make = () => {
      box = document.createElement('div');
      box.style.cssText = 'position:fixed;left:-9999px;top:0;width:200px;height:120px;opacity:0';
      const inner = document.createElement('div');
      box.appendChild(inner);
      document.body.appendChild(box);
      player = new w.YT.Player(inner, {
        videoId: id,
        playerVars: { controls: 0, playsinline: 1 },
        events: {
          onReady: () => {
            try { player.mute(); } catch {}
            let n = 0;
            poll = setInterval(() => {
              n++;
              const d = Number(player.getDuration?.());
              if (d > 0) finish(d);
              else if (n === 6) { try { player.playVideo(); } catch {} }
            }, 300);
          },
          onError: () => finish(0),
        },
      });
    };
    if (w.YT && w.YT.Player) make();
    else {
      const prev = w.onYouTubeIframeAPIReady;
      w.onYouTubeIframeAPIReady = () => { if (prev) prev(); make(); };
      if (!document.getElementById('yt-api')) {
        const s = document.createElement('script');
        s.id = 'yt-api';
        s.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(s);
      }
    }
  });
}

function Mon({ label, tone, src, off }: { label: string; tone: string; src: string; off?: boolean }) {
  return (
    <div className={`opmon ${tone}`}>
      <div className="oplabel">{label}</div>
      <div className="player mon">
        <iframe key={src} src={src} title={label} style={fill} />
        {off && <div className="opoff">OFF AIR</div>}
      </div>
    </div>
  );
}

export default function Control({ params }: { params: { id: string } }) {
  const [p, setP] = useState<P | null>(null);
  const [tab, setTab] = useState<Tab>('slides');
  const [sel, setSel] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);
  const [f, setF] = useState(empty);
  const [bg, setBg] = useState('');
  const [code, setCode] = useState('');
  const [pn, setPn] = useState('');
  const [bn, setBn] = useState('');
  const [tk, setTk] = useState('');
  const [copied, setCopied] = useState(false);
  const [up, setUp] = useState<{ k: MediaKey; pct: number } | null>(null);
  const [upErr, setUpErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [now, setNow] = useState(Date.now());
  const [skew, setSkew] = useState(0);
  const [prevCam, setPrevCam] = useState(0);
  const [lib, setLib] = useState<{ id: string; name: string; value: string }[]>([]);
  const [bgName, setBgName] = useState('');
  const loadLib = useCallback(async () => {
    try {
      const r = await fetch('/api/backgrounds', { cache: 'no-store' });
      if (r.ok) setLib(await r.json());
    } catch {}
  }, []);
  useEffect(() => {
    loadLib();
    window.addEventListener('bg-changed', loadLib);
    return () => window.removeEventListener('bg-changed', loadLib);
  }, [loadLib]);
  const set = (k: string, v: string) => setF((o) => ({ ...o, [k]: v }));

  // Reads the length of older slides by itself, so every slide knows when it ends.
  const [tried] = useState(() => new Set<string>());
  useEffect(() => {
    if (!p) return;
    const need = p.items.filter((it) => !it.countdown && (it.video || it.audio) && !it.duration && !tried.has(String(it.video || it.audio)));
    if (need.length === 0) return;
    need.forEach((it) => tried.add(String(it.video || it.audio)));
    (async () => {
      const found: Record<string, number> = {};
      for (const it of need) {
        const vl = it.video || '';
        const link = String(it.video || it.audio);
        const isYt = /youtu\.be\/|youtube\.com\//i.test(vl);
        const d = vl ? (isYt ? await ytDuration(vl) : await probeMedia(vl, 'video')) : await probeMedia(link, 'audio');
        if (d > 0) found[link] = Math.ceil(d) + (isYt ? 2 : 0);
      }
      if (Object.keys(found).length === 0) return;
      const r = await fetch(`/api/programs/${params.id}`, { cache: 'no-store' });
      if (!r.ok) return;
      const fresh = await r.json();
      const items = fresh.items.map((x: Item) => {
        const l = String(x.video || x.audio || '');
        return !x.countdown && !x.duration && found[l] ? { ...x, duration: found[l] } : x;
      });
      save({ items });
    })();
  });

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/programs/${params.id}`, { cache: 'no-store' });
      if (r.ok) {
        const d = await r.json();
        setP(d);
        setSkew(new Date(d.serverNow).getTime() - Date.now());
      }
    } catch {}
  }, [params.id]);
  useEffect(() => {
    load();
    const h = setInterval(load, 1000);
    return () => clearInterval(h);
  }, [load]);
  useEffect(() => {
    const c = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(c);
  }, []);
  // Keeps the saved background visible and editable in the admin panel.
  const savedBg = p ? p.background || '' : null;
  useEffect(() => {
    if (savedBg === null) return;
    if (savedBg.startsWith('code:')) setCode(savedBg.slice(5));
    else if (savedBg !== '' && savedBg !== 'night') setBg(savedBg);
  }, [savedBg]);

  async function save(patch: Partial<P>) {
    const r = await fetch(`/api/programs/${params.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
    if (r.ok) setP(await r.json());
  }

  async function saveBg() {
    const name = bgName.trim();
    if (!name || !p || !p.background) return;
    const r = await fetch('/api/backgrounds', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, value: p.background }) });
    if (r.ok) { setBgName(''); window.dispatchEvent(new Event('bg-changed')); }
  }

  async function pick(k: MediaKey, file?: File) {
    if (!file) return;
    setUpErr('');
    setUp({ k, pct: 0 });
    try {
      const u = await uploadToCloudinary(file, (pct) => setUp({ k, pct }));
      set(k, u);
      fetch('/api/media', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: u, kind: k, name: file.name }) }).then(() => window.dispatchEvent(new Event('media-changed'))).catch(() => {});
    } catch (e) {
      setUpErr('Upload failed: ' + (e as Error).message);
    } finally {
      setUp(null);
    }
  }

  if (!p) return <main className="op">Loading…</main>;

  const bgNow = p.background || '';
  const ui: Ui = p.ui || {};
  const last = p.items.length - 1;
  const si = Math.min(sel, Math.max(p.items.length - 1, 0));
  const prev = p.items[si];
  const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/live/${p._id}`;
  const eff = p.isLive && p.shownAt ? locate(p.items, p.currentIndex, (now + skew - new Date(p.shownAt).getTime()) / 1000, true) : null;
  const liveIdx = eff ? eff.index : p.currentIndex;

  async function submit() {
    if (!p || up || busy) return;
    const secs = f.countdown ? Math.round(parseFloat(f.countdown) * 60) : 0;
    const sh = f.show ? Math.round(parseFloat(f.show)) : 0;
    const title = f.title.trim() || f.text.trim().slice(0, 40) || (secs ? 'Break' : '');
    const vl = f.video.trim();
    const al = f.audio.trim();
    if (!title && !f.image.trim() && !vl) return;
    let duration: number | undefined;
    setNote('');
    if (!secs && (vl || al)) {
      setBusy(true);
      const isYt = /youtu\.be\/|youtube\.com\//i.test(vl);
      const d = vl ? (isYt ? await ytDuration(vl) : await probeMedia(vl, 'video')) : await probeMedia(al, 'audio');
      setBusy(false);
      if (d > 0) duration = Math.ceil(d) + (isYt ? 2 : 0);
      else setNote('Could not read the length of this media, so this slide will not move on by itself.');
    }
    const base = {
      title: title || 'Slide',
      text: f.text.trim(),
      image: f.image.trim(),
      audio: al,
      video: vl,
      countdown: secs > 0 ? secs : undefined,
      duration,
      show: sh > 0 ? sh : undefined,
      speaker: f.speaker.trim() || undefined,
      size: f.size || undefined,
      font: f.font || undefined,
      color: f.color || undefined,
    };
    if (editing !== null) save({ items: p.items.map((x, j) => (j === editing ? { ...x, ...base } : x)) });
    else save({ items: [...p.items, base] });
    setF(empty);
    setEditing(null);
    setTab('slides');
  }

  function startEdit(i: number) {
    if (!p) return;
    const it = p.items[i];
    setF({
      title: it.title,
      text: it.text || '',
      image: it.image || '',
      audio: it.audio || '',
      video: it.video || '',
      countdown: it.countdown ? String(it.countdown / 60) : '',
      show: it.show ? String(it.show) : '',
      speaker: it.speaker || '',
      size: it.size || '',
      font: it.font || '',
      color: it.color || '',
    });
    setEditing(i);
    setTab('add');
  }

  function remove(i: number) {
    if (!p || !confirm('Delete this slide?')) return;
    const ci = Math.max(0, Math.min(p.currentIndex - (i < p.currentIndex ? 1 : 0), p.items.length - 2));
    save({ items: p.items.filter((_, j) => j !== i), currentIndex: ci });
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'slides', label: 'Slides' },
    { id: 'add', label: editing !== null ? 'Edit' : 'Add' },
    { id: 'look', label: 'Look' },
    { id: 'tags', label: 'Tags' },
    { id: 'audio', label: 'Audio' },
    { id: 'camera', label: 'Camera' },
    { id: 'live', label: 'Live' },
  ];

  const mediaRow = (k: MediaKey, placeholder: string) => (
    <div className="row">
      <input value={f[k]} onChange={(e) => set(k, e.target.value)} placeholder={placeholder} />
      <label className="btn ghost" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
        {up?.k === k ? `${up.pct}%` : 'Upload'}
        <input
          type="file"
          accept={`${k}/*`}
          hidden
          disabled={!!up}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            pick(k, file);
          }}
        />
      </label>
    </div>
  );

  const chipsOf = (it: Item, live: boolean) => {
    const c: { t: string; k?: string }[] = [];
    if (live) c.push({ t: 'LIVE', k: 'live' });
    if (it.camera) c.push({ t: 'Camera', k: 'cam' });
    if (it.text) c.push({ t: 'Text' });
    if (it.image) c.push({ t: 'Image' });
    if (it.audio) c.push({ t: 'Audio' });
    if (it.video) c.push({ t: 'Video' });
    if (it.countdown) c.push({ t: `Break ${Math.round(it.countdown / 60)} min` });
    if (!it.countdown && (it.audio || it.video)) c.push(it.duration ? { t: mmss(it.duration) } : { t: 'Length unknown', k: 'warn' });
    if (!it.countdown && it.show) c.push({ t: `${it.show}s` });
    return c;
  };

  const goLive = () => {
    if (p.isLive && !confirm('Stop the live broadcast?')) return;
    save({ isLive: !p.isLive });
  };

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <main className="op">
      <div className="opbar">
        <div>
          <Link href="/admin" style={{ color: '#9ca3af' }}>← All programs</Link>
          <h1>{p.title}</h1>
        </div>
        <button className={`opgo ${p.isLive ? 'on' : ''}`} onClick={goLive}>{p.isLive ? '● ON AIR' : 'Go live'}</button>
      </div>
      {note && <p className="sub" style={{ color: 'var(--live)' }}>{note}</p>}

      {tab === 'slides' && (
        <>
          <div className="card">
            <div className="opmons">
              {prevCam > 0 ? (
                <div className="opmon pv">
                  <div className="oplabel">PREVIEW · CAM {prevCam}</div>
                  <div className="player mon">
                    <CameraView cam={prevCam} sound={false} />
                  </div>
                </div>
              ) : (
                <Mon label="PREVIEW" tone="pv" src={`/live/${p._id}?mon=1&slide=${si}`} />
              )}
            </div>
            <div className="camsrc">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  className={'camb ' + (prevCam === n ? 'sel' : '') + ' ' + (ui.cam === n ? 'onair' : '')}
                  onClick={() => setPrevCam(prevCam === n ? 0 : n)}
                >
                  Cam {n}{ui.cam === n ? ' ●' : ''}
                </button>
              ))}
            </div>
            {prevCam > 0 ? (
              <button className="oppush" onClick={() => save({ ui: { cam: prevCam, blank: false } })}>Push Camera {prevCam} to live ▸</button>
            ) : (
              <button className="oppush" disabled={!prev} onClick={() => save({ currentIndex: si, ui: { cam: 0, blank: false } })}>Push to live ▸</button>
            )}
            {!!ui.cam && (
              <button className="ghost" style={{ width: '100%' }} onClick={() => save({ ui: { cam: 0, blank: false } })}>
                Camera {ui.cam} is live · Back to slides
              </button>
            )}
          </div>

          <div className="qa">
            <button className="qbtn" disabled={liveIdx >= last} onClick={() => { save({ currentIndex: liveIdx + 1, ui: { cam: 0, blank: false } }); setSel(liveIdx + 1); }}>Push next ▸▸</button>
            <button className={`qbtn dark ${ui.blackout ? 'on' : ''}`} onClick={() => save({ ui: { blackout: !ui.blackout } })}>{ui.blackout ? 'Blackout ON' : 'Blackout'}</button>
          </div>

          <div className="sechead">
            <h2>Slides ({p.items.length})</h2>
            <button onClick={() => { setEditing(null); setF(empty); setTab('add'); }}>+ Add slide</button>
          </div>
          {p.items.length === 0 && <div className="empty">No slides yet. Tap Add slide.</div>}
          {p.items.map((it, i) => {
            const isLive = i === liveIdx && p.isLive;
            return (
              <div className={`oprow ${i === si ? 'pv' : ''} ${isLive ? 'lv' : ''} ${it.camera ? 'cam' : ''}`} key={i}>
                <span className="num">{i + 1}</span>
                <button className="t" onClick={() => { setSel(i); setPrevCam(0); }}>
                  <strong>{it.title}</strong>
                  <span className="chips">
                    {chipsOf(it, isLive).map((c, k) => (
                      <span key={k} className={`chip ${c.k || ''}`}>{c.t}</span>
                    ))}
                  </span>
                </button>
                <button className="ic pushi" onClick={() => { setSel(i); setPrevCam(0); save({ currentIndex: i, ui: { cam: 0, blank: false } }); }} aria-label="Push slide to live">Push</button>
                <button className="ghost ic" onClick={() => startEdit(i)} aria-label="Edit slide"><Ic d={D.edit} /></button>
                <button className="ghost ic" onClick={() => remove(i)} aria-label="Delete slide"><Ic d={D.del} /></button>
              </div>
            );
          })}
          <details className="help">
            <summary>How slides move on by themselves</summary>
            <p>A slide moves to the next one by itself when its audio, video, break or &quot;show for&quot; time ends. A slide with none of these stays until you push another. After the last slide only the background stays.</p>
            <p>Slides tagged &quot;Length unknown&quot; cannot do this: open Edit and press Save changes to read the length again.</p>
          </details>
        </>
      )}

      {tab === 'add' && (
        <>
          <div className="sechead"><h2>{editing !== null ? `Edit slide ${editing + 1}` : 'New slide'}</h2></div>

          <div className="card">
            <h2>Basics</h2>
            <label className="fld"><span>Slide name (for your list)</span><input value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Welcome" /></label>
            <label className="fld"><span>Text on the slide</span><input value={f.text} onChange={(e) => set('text', e.target.value)} placeholder="What viewers read" /></label>
            <label className="fld"><span>Speaker name (optional)</span><input value={f.speaker} onChange={(e) => set('speaker', e.target.value)} placeholder="Shown on image or video slides" /></label>
          </div>

          <div className="card">
            <h2>Media</h2>
            <div className="fld"><span>Image</span>{mediaRow('image', 'Paste a link or upload')}</div>
            <div className="fld"><span>Audio</span>{mediaRow('audio', 'Paste a link or upload')}</div>
            <div className="fld"><span>Video</span>{mediaRow('video', 'Paste a link or upload')}</div>
            {upErr && <p className="err">{upErr}</p>}
            <MediaLibrary
              slides={p.items}
              onUse={(m) => {
                if (m.kind === 'pdf') save({ items: [...p.items, ...pdfSlides(m.url, m.pages || 1, m.name)] });
                else set(m.kind, m.url);
              }}
            />
            <PdfImport onDone={(s) => save({ items: [...p.items, ...s] })} />
          </div>

          <div className="card">
            <h2>Timing</h2>
            <label className="fld"><span>Break countdown (minutes)</span><input type="number" min="0" step="0.5" value={f.countdown} onChange={(e) => set('countdown', e.target.value)} placeholder="Leave empty if not a break" /></label>
            <label className="fld"><span>Show for (seconds)</span><input type="number" min="0" step="1" value={f.show} onChange={(e) => set('show', e.target.value)} placeholder="Leave empty to stay until you push another" /></label>
          </div>

          <div className="card">
            <h2>Text style</h2>
            <div className="row">
              <select value={f.size} onChange={(e) => set('size', e.target.value)}>
                <option value="">Size: Medium</option>
                <option value="sm">Size: Small</option>
                <option value="lg">Size: Large</option>
                <option value="xl">Size: Extra large</option>
              </select>
              <select value={f.font} onChange={(e) => set('font', e.target.value)}>
                <option value="">Font: Default</option>
                <option value="bn">Font: Bangla sans</option>
                <option value="bnserif">Font: Bangla serif</option>
                <option value="ar">Font: Arabic</option>
              </select>
            </div>
            <div className="row" style={{ alignItems: 'center', marginBottom: 0 }}>
              <span className="sub" style={{ margin: 0 }}>Text colour</span>
              <input type="color" value={f.color || '#ffffff'} onChange={(e) => set('color', e.target.value)} />
              {f.color && <button className="ghost" onClick={() => set('color', '')}>Reset</button>}
            </div>
          </div>

          <div className="savebar">
            <button onClick={submit} disabled={!!up || busy}>{up ? 'Uploading…' : busy ? 'Reading length…' : editing !== null ? 'Save changes' : 'Add slide'}</button>
            {editing !== null && <button className="ghost" onClick={() => { setEditing(null); setF(empty); setTab('slides'); }}>Cancel</button>}
          </div>
        </>
      )}

      {tab === 'look' && (
        <>
          <div className="card">
            <h2>Start time</h2>
            <p className="hint">Viewers see a countdown until this time.</p>
            <div className="row" style={{ marginBottom: 0 }}>
              <input type="datetime-local" value={toLocal(p.startAt)} onChange={(e) => save({ startAt: e.target.value ? new Date(e.target.value).toISOString() : null })} />
            </div>
          </div>

          <div className="card">
            <h2>Background</h2>
            <div className="seg">
              <button className={`ghost ${bgNow === '' ? 'on' : ''}`} onClick={() => save({ background: '' })}>Plain</button>
              <button className={`ghost ${bgNow === 'night' ? 'on' : ''}`} onClick={() => save({ background: 'night' })}>Night sky</button>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <input value={bg} onChange={(e) => setBg(e.target.value)} placeholder="Image link (e.g. /sky.jpg)" />
              <button onClick={() => { if (bg.trim()) { save({ background: bg.trim() }); } }}>Use image</button>
            </div>
            <p className="hint" style={{ marginBottom: 0 }}>Now: {bgNow === 'night' ? 'Night sky' : bgNow.startsWith('code:') ? 'Custom code' : bgNow || 'Plain'}</p>
            <div style={{ marginTop: 14 }}>
              <p className="hint" style={{ margin: '0 0 8px' }}>সেভ করা ব্যাকগ্রাউন্ড</p>
              {lib.length === 0 && <p className="hint">এখনো নেই। Admin পেজে যোগ করুন, বা নিচে বর্তমানটা সেভ করুন।</p>}
              {lib.map((b) => (
                <button key={b.id} className={`ghost ${bgNow === b.value ? 'on' : ''}`} style={{ width: '100%', textAlign: 'left', marginBottom: 6 }} onClick={() => save({ background: b.value })}>{b.name}</button>
              ))}
              {bgNow && (
                <div className="row" style={{ marginTop: 8, marginBottom: 0 }}>
                  <input value={bgName} onChange={(e) => setBgName(e.target.value)} placeholder="বর্তমানটা সেভ করতে নাম দিন" />
                  <button onClick={saveBg}>⭐ সেভ</button>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <h2>Custom code background</h2>
            <p className="hint">Paste HTML, CSS or JavaScript. It runs behind your text slides.</p>
            <div className="row"><textarea value={code} onChange={(e) => setCode(e.target.value)} placeholder="<style>...</style>" rows={6} /></div>
            <button onClick={() => { if (code.trim()) { save({ background: 'code:' + code }); } }}>Use code</button>
          </div>

          <div className="card">
            <h2>Saved backgrounds</h2>
            <p className="hint">Set a background, give it a name, and it stays here as a button.</p>
            <div className="row">
              <input value={pn} onChange={(e) => setPn(e.target.value)} placeholder="Name (e.g. Stage blue)" />
              <button onClick={() => { const n = pn.trim(); if (!n || !bgNow || bgNow === 'night') return; save({ ui: { bgList: [...(ui.bgList || []).filter((x) => x.name !== n), { name: n, value: bgNow }] } }); setPn(''); }}>Save current</button>
            </div>
            <div className="seg">
              {(ui.bgList || []).map((x) => (
                <span key={x.name} style={{ display: 'flex', gap: 4, flex: 1 }}>
                  <button className={`ghost ${bgNow === x.value ? 'on' : ''}`} onClick={() => save({ background: x.value })}>{x.name}</button>
                  <button className="ghost" style={{ flex: 'none' }} onClick={() => { if (confirm('Delete "' + x.name + '"?')) save({ ui: { bgList: (ui.bgList || []).filter((y) => y.name !== x.name) } }); }}>✕</button>
                </span>
              ))}
            </div>
          </div>
        </>
      )}

      {tab === 'tags' && (
        <>
          <div className="card">
            <LowerThirdControl ui={ui} save={save} />
          </div>
          <button className="ghost" style={{ width: '100%' }} onClick={() => window.open(window.location.pathname.replace('/program/', '/control/'), '_blank')}>Open controller ▸</button>
        </>
      )}

      {tab === 'audio' && (
        <div className="card">
          <AudioControl ui={ui} save={save} items={p.items} />
          <VideoControl ui={ui} save={save} items={p.items} />
        </div>
      )}

      {tab === 'live' && (
        <>
          <div className="card">
            <h2>Broadcast</h2>
            <button className={`bigtoggle ${p.isLive ? 'on' : ''}`} onClick={goLive}>{p.isLive ? '● ON AIR · tap to stop' : 'Go live'}</button>
            <div className="qa" style={{ marginBottom: 0 }}>
              <button className={`qbtn dark ${ui.blackout ? 'on' : ''}`} onClick={() => save({ ui: { blackout: !ui.blackout } })}>{ui.blackout ? 'Blackout ON' : 'Blackout'}</button>
              <button className="qbtn" onClick={() => window.open(window.location.pathname.replace('/program/', '/control/'), '_blank')}>Open controller ▸</button>
            </div>
          </div>

          <div className="card">
            <h2>Announcement bar</h2>
            <p className="hint">Appears at once over any slide.</p>
            <div className="row"><input value={bn} onChange={(e) => setBn(e.target.value)} placeholder={ui.banner?.text || 'Type the announcement'} /></div>
            <div className="row" style={{ marginBottom: 0 }}>
              <button onClick={() => { const t = bn.trim() || ui.banner?.text || ''; if (t) { save({ ui: { banner: { text: t, on: true } } }); setBn(''); } }}>Show</button>
              <button className="ghost" onClick={() => save({ ui: { banner: { text: ui.banner?.text || '', on: false } } })}>Hide</button>
            </div>
            {ui.banner?.on && <p className="hint" style={{ margin: '10px 0 0' }}>Showing: {ui.banner.text}</p>}
          </div>


          <div className="card">
            <h2>Scrolling text</h2>
            <p className="hint">Moves along the bottom of the screen.</p>
            <div className="row"><input value={tk} onChange={(e) => setTk(e.target.value)} placeholder={ui.ticker?.text || 'Type the scrolling text'} /></div>
            <div className="row" style={{ marginBottom: 0 }}>
              <button onClick={() => { const t = tk.trim() || ui.ticker?.text || ''; if (t) { save({ ui: { ticker: { ...ui.ticker, text: t, on: true } } }); setTk(''); } }}>Show</button>
              <button className="ghost" onClick={() => save({ ui: { ticker: { ...ui.ticker, text: ui.ticker?.text || '', on: false } } })}>Hide</button>
            </div>
            {ui.ticker?.on && <p className="hint" style={{ margin: '10px 0 0' }}>Showing: {ui.ticker.text}</p>}
          </div>

          <div className="card">
            <h2>Screens and links</h2>
            <p className="hint">Open the main screen on the device that plays the program. It plays the break alert sound. Tap ▶ once there.</p>
            <div className="row"><Link className="btn" href={`/live/${p._id}?host=1`} target="_blank">Open main screen</Link></div>
            <label className="fld"><span>Viewer link</span><input readOnly value={url} onFocus={(e) => e.currentTarget.select()} /></label>
            <label className="fld"><span>Clean output link (for streaming)</span><input readOnly value={`${url}?out=1`} onFocus={(e) => e.currentTarget.select()} /></label>
            <div className="row" style={{ marginBottom: 0 }}>
              <button className="ghost" onClick={() => copy(url)}>{copied ? 'Copied ✓' : 'Copy viewer link'}</button>
              <button className="ghost" onClick={() => copy(`${url}?out=1`)}>{copied ? 'Copied ✓' : 'Copy output link'}</button>
            </div>
          </div>
        </>
      )}

      <div style={{ display: tab === 'camera' ? 'block' : 'none' }}>
        <div className="card">
          <h2>Live Camera</h2>
          <CameraPanel />
        </div>
      </div>

      <nav className="opnav">
        {tabs.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <Ic d={D[t.id]} />
            {t.label}
          </button>
        ))}
      </nav>
    </main>
  );
}
