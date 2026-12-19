'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import RemoteBtns from '@/components/RemoteBtns';
import RemotePlayer from '@/components/RemotePlayer';
import { useRemoteBtns, type RBtn } from '@/lib/useRemoteBtns';

type Tab = 'my' | 'tag' | 'audio' | 'video';

const IC: Record<string, string> = {
  moon: 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z',
  image: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M9 9h.01',
  tag: 'M20 12l-8 8-9-9V4h7l10 9zM8 8h.01M3 3l18 18',
  music: 'M9 18V5l12-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM21 16a3 3 0 11-6 0 3 3 0 016 0zM3 3l18 18',
  film: 'M15 10l5-3v10l-5-3M4 6h10a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1zM3 3l18 18',
  power: 'M12 3v8M6.3 6.3a8 8 0 1011.4 0',
  speaker: 'M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14',
  muted: 'M11 5L6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6',
};

function Ic({ d, s = 28 }: { d: string; s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function probe(url: string, kind: 'audio' | 'video'): Promise<number> {
  return new Promise((resolve) => {
    const el: HTMLMediaElement = kind === 'audio' ? new Audio() : document.createElement('video');
    let done = false;
    let tm: any;
    const end = (n: number) => {
      if (done) return;
      done = true;
      clearTimeout(tm);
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

const fmt = (x: number) => {
  const s = Math.max(0, Math.floor(x));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const CSS = `
.rm{min-height:100vh;background:#e4eefb;font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif;color:#1c2140;display:flex;justify-content:center}
.rm .card{width:100%;max-width:440px;min-height:100vh;background:#fff;padding:14px 18px 28px;box-sizing:border-box}
@media(min-width:520px){.rm{padding:24px 0}.rm .card{min-height:0;border-radius:36px;box-shadow:0 18px 50px rgba(74,70,224,.18)}}
.rm .top{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}
.rm .back{color:#9aa4c4;font-size:30px;line-height:1;text-decoration:none;width:34px}
.rm h1{font-size:19px;font-weight:600;margin:0;text-align:center;flex:1}
.rm h1 small{display:block;font-size:12px;font-weight:400;color:#8b95b8;margin-top:1px}
.rm .pill{font-size:12px;font-weight:700;width:34px;text-align:right;color:#b3bad3}
.rm .pill.on{color:#e0344a}
.rm .hr{display:flex;align-items:center;justify-content:flex-end;gap:6px;min-width:34px}
.rm .pill{width:auto}
.rm .edbtn{all:unset;box-sizing:border-box;width:34px;height:34px;border-radius:50%;background:#e8eefc;color:#4a46e0;font-size:17px;display:flex;align-items:center;justify-content:center;cursor:pointer}
.rm .edbtn.on{background:#4a46e0;color:#fff}
.rm .circles{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 10px;justify-items:center;margin-bottom:6px}
.rm .cw{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:12.5px;color:#4a5280}
.rm .c{all:unset;box-sizing:border-box;width:66px;height:66px;border-radius:50%;background:#4a46e0;display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .08s,background .15s}
.rm .c:active{transform:scale(.93)}
.rm .c.off{background:#b9bdf0}
.rm .c.hot{background:#e0344a}
.rm .lab{text-align:center;font-size:15px;color:#2a3158;margin:16px 0 8px}
.rm .tabs{display:flex;gap:6px;justify-content:center;margin:16px 0 8px}
.rm .tab{all:unset;box-sizing:border-box;padding:7px 16px;border-radius:99px;background:#e8eefc;color:#4a46e0;font-size:14px;font-weight:600;cursor:pointer}
.rm .tab.on{background:#4a46e0;color:#fff}
.rm .chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:6px}
.rm .chip{all:unset;box-sizing:border-box;flex:none;padding:5px 12px;border-radius:99px;border:1px solid #c9d6f7;color:#4a5280;font-size:13px;cursor:pointer}
.rm .chip.on{background:#dfe6fb;border-color:#4a46e0;color:#4a46e0;font-weight:600}
.rm .keys{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.rm .k{all:unset;box-sizing:border-box;min-height:54px;padding:8px 10px;border-radius:12px;background:#6f9bf5;color:#fff;font-size:15px;font-weight:600;text-align:center;display:flex;align-items:center;justify-content:center;cursor:pointer;word-break:break-word;line-height:1.2;-webkit-tap-highlight-color:transparent}
.rm .k:active{filter:brightness(.92)}
.rm .k.on{background:#4a46e0}
.rm .k.dis{opacity:.4}
.rm .k small{display:block;font-size:11px;font-weight:400;opacity:.85}
.rm .slides{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center}
.rm .slides .mid{font-size:14px;color:#6a73a0;min-width:64px;text-align:center}
.rm .volrow{display:flex;gap:10px;align-items:center}
.rm .mute{all:unset;box-sizing:border-box;flex:none;width:44px;height:44px;border-radius:50%;background:#4a46e0;display:flex;align-items:center;justify-content:center;cursor:pointer}
.rm .mute.off{background:#b9bdf0}
.rm .vol{position:relative;flex:1;height:44px;border-radius:12px;background:#7ba0f7;overflow:hidden}
.rm .vol .fill{position:absolute;left:0;top:0;bottom:0;background:#4a46e0}
.rm .vol .num{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:18px;font-weight:600;pointer-events:none}
.rm .vol input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;touch-action:pan-y}
.rm .np{font-size:13px;color:#6a73a0;text-align:center;margin:14px 0 6px;min-height:18px;word-break:break-word}
.rm .media{display:flex;align-items:center;justify-content:center;gap:14px}
.rm .mb{all:unset;box-sizing:border-box;width:46px;height:46px;border-radius:50%;background:#4a46e0;display:flex;align-items:center;justify-content:center;cursor:pointer}
.rm .mb.big{width:54px;height:54px}
.rm .mb.dim{background:none;color:#a3abc9;font-size:14px;font-weight:600;width:52px}
.rm .mb.off{opacity:.35}
.rm .err{color:#e0344a;font-size:13px;text-align:center;margin-top:12px}
.rm .empty{grid-column:1/-1;text-align:center;color:#8b95b8;font-size:14px;padding:14px 0}
`;

export default function Remote({ params }: { params: { id: string } }) {
  const [p, setP] = useState<any>(null);
  const [err, setErr] = useState('');
  const [skew, setSkew] = useState(0);
  const [tab, setTab] = useState<Tab>('my');
  const [sec, setSec] = useState('');
  const [busy, setBusy] = useState('');
  const [volLocal, setVolLocal] = useState<number | null>(null);
  const [, tick] = useState(0);
  const pRef = useRef<any>(null);
  pRef.current = p;
  const lastVol = useRef(0);
  const volRef = useRef<number | null>(null);
  const [edit, setEdit] = useState(false);
  const skewRef = useRef(0);
  skewRef.current = skew;
  const rb = useRemoteBtns(patch, () => ({ ui: pRef.current?.ui || {}, skew: skewRef.current, list: pRef.current?.ui?.lowerList || [] }));
  const rbRef = useRef(rb);
  rbRef.current = rb;
  const firedRef = useRef('');
  useEffect(() => {
    const dhaka = () => {
      const q = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(Date.now() + skewRef.current));
      const g = (t: string) => Number(q.find((x) => x.type === t)?.value);
      return { day: g('year') + '-' + g('month') + '-' + g('day'), min: (g('hour') % 24) * 60 + g('minute') };
    };
    const armed = dhaka();
    const id = setInterval(() => {
      const n = dhaka();
      for (const b of ((pRef.current?.ui?.remoteBtns || []) as RBtn[])) {
        if (!b.auto || !b.at || b.kind) continue;
        const [hh, mm] = b.at.split(':').map(Number);
        const target = (hh || 0) * 60 + (mm || 0);
        const diff = n.min - target;
        const key = n.day + '|' + b.id + '|' + b.at;
        if (diff < 0 || diff > 2 || firedRef.current.includes(key)) continue;
        if (n.day === armed.day && armed.min > target) continue;
        firedRef.current += ';' + key;
        rbRef.current.start(b);
      }
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/programs/${params.id}`, { cache: 'no-store' });
      if (r.ok) {
        const d = await r.json();
        setP(d);
        setSkew(new Date(d.serverNow).getTime() - Date.now());
        setErr('');
      }
    } catch {}
  }, [params.id]);

  useEffect(() => {
    load();
    const h = setInterval(load, 1500);
    return () => clearInterval(h);
  }, [load]);

  useEffect(() => {
    const h = setInterval(() => tick((x) => x + 1), 500);
    return () => clearInterval(h);
  }, []);

  async function patch(body: any) {
    const cur = pRef.current;
    const l = body?.ui?.lower;
    if (l?.look === 'slide' && cur) {
      const it: any = cur.items?.find((s: any) => s.title === l.name) || cur.items?.[l.slide];
      body = { ...body, ui: { ...body.ui, lower: { ...l, img: it?.image || '' } } };
    }
    try {
      const r = await fetch(`/api/programs/${params.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (r.ok) {
        setP(await r.json());
        setErr('');
      } else setErr('সেভ হয়নি, আবার চাপুন।');
    } catch {
      setErr('নেট নেই।');
    }
  }

  if (!p) {
    return (
      <main className="rm">
        <style>{CSS}</style>
        <div className="card"><p className="lab">লোড হচ্ছে…</p></div>
      </main>
    );
  }

  const ui: any = p.ui || {};
  const items: any[] = p.items || [];
  const idx = p.currentIndex || 0;
  const last = items.length - 1;
  const lower = ui.lower;
  const tags: any[] = ui.lowerList || [];
  const secs: { id: string; name: string }[] = ui.lowerSecs || [];
  const srv = () => Date.now() + skew;

  // ---- tags ----
  const same = (x: any) => !!(lower && lower.on && lower.name === x.name && (lower.sub || '') === (x.sub || '') && (lower.details || '') === (x.details || '') && (lower.cid || 0) === (x.cid || 0));
  function tapTag(x: any) {
    if (x.look === 'act') return;
    rb.stop(false);
    if (same(x)) {
      if (x.look === 'quiz' && !lower.reveal) patch({ ui: { lower: { ...lower, reveal: true } } });
      else patch({ ui: { lower: { ...lower, on: false } } });
      return;
    }
    patch({ ui: { lower: { ...x, on: true, n: Date.now() } } });
  }
  function hideTags() {
    rb.stop(false);
    const u: any = {};
    if (ui.lower) u.lower = { ...ui.lower, on: false };
    if (ui.banner) u.banner = { ...ui.banner, on: false };
    if (ui.ticker) u.ticker = { ...ui.ticker, on: false };
    if (Object.keys(u).length) patch({ ui: u });
  }

  // ---- audio / video ----
  const posOf = (a: any) =>
    a.loop && a.dur ? (a.playing ? a.off + (srv() - a.at) / 1000 : a.off) % a.dur : Math.min(a.dur || 1e9, Math.max(0, a.playing ? a.off + (srv() - a.at) / 1000 : a.off));
  const mk: 'audio' | 'video' | null = ui.audio?.url ? 'audio' : ui.video?.url ? 'video' : null;
  const M: any = mk ? ui[mk] : null;
  const pos = M ? posOf(M) : 0;
  const ended = !!(M && M.dur && M.playing && pos >= M.dur);
  const updM = (x: any) => {
    if (!M || !mk) return;
    patch({ ui: { [mk]: { ...M, off: pos, at: srv(), ...x } } });
  };
  const jump = (d: number) => {
    if (!M) return;
    const t = pos + d;
    updM({ off: Math.max(0, M.dur ? Math.min(M.dur - 0.5, t) : t) });
  };
  async function startMedia(kind: 'audio' | 'video', it: any) {
    rb.stop(false);
    const cur = ui[kind];
    if (cur?.url === it.url) {
      const ps = posOf(cur);
      const end = !!(cur.dur && cur.playing && ps >= cur.dur);
      patch({ ui: { [kind]: { ...cur, off: end ? 0 : ps, at: srv(), playing: end ? true : !cur.playing } } });
      return;
    }
    if (busy) return;
    setBusy(it.url);
    const dur = await probe(it.url, kind);
    setBusy('');
    const vol = cur?.url && typeof cur.vol === 'number' ? cur.vol : typeof ui[kind + 'Vol'] === 'number' ? ui[kind + 'Vol'] : 1;
    patch({ ui: { [kind]: { url: it.url, name: it.name, dur: Math.ceil(dur), playing: true, off: 0, at: srv(), vol, n: Date.now(), loop: false } } });
  }

  // ---- volume ----
  const curVol: number =
    ui.audio?.url && typeof ui.audio.vol === 'number' ? ui.audio.vol : ui.video?.url && typeof ui.video.vol === 'number' ? ui.video.vol : typeof ui.audioVol === 'number' ? ui.audioVol : 1;
  const volShown = Math.round(clamp01(volLocal ?? curVol) * 100);
  function sendVol(v: number, keepSaved = false) {
    const cur = pRef.current?.ui || {};
    const u: any = {};
    if (!keepSaved) {
      u.audioVol = v;
      u.videoVol = v;
    }
    if (cur.audio?.url) u.audio = { ...cur.audio, vol: v };
    if (cur.video?.url) u.video = { ...cur.video, vol: v };
    if (Object.keys(u).length) patch({ ui: u });
  }
  function toggleMute() {
    if (curVol > 0) sendVol(0, true);
    else sendVol(typeof ui.audioVol === 'number' && ui.audioVol > 0 ? ui.audioVol : 1, true);
  }
  function endVol() {
    if (volRef.current !== null) sendVol(volRef.current);
    volRef.current = null;
    setTimeout(() => setVolLocal(null), 1200);
  }

  // ---- lists to show ----
  const shownTags = tags
    .map((x, i) => ({ x, i }))
    .filter(({ x }) => x.look !== 'act' && (sec === '' ? true : sec === '_' ? !secs.some((s) => s.id === x.sec) : x.sec === sec));
  const audioList: any[] = ui.audioList || [];
  const videoList: any[] = ui.videoList || [];
  const hasUnsec = tags.some((x) => x.look !== 'act' && !secs.some((s) => s.id === x.sec));

  return (
    <main className="rm">
      <style>{CSS}</style>
      <div className="card">
        <div className="top">
          <Link className="back" href={`/control/${params.id}`} aria-label="Controller">‹</Link>
          <h1>Remote Control<small>{p.title}</small></h1>
          <div className="hr">
            <span className={`pill ${p.isLive ? 'on' : ''}`}>{p.isLive ? '● LIVE' : ''}</span>
            <button className={`edbtn ${edit ? 'on' : ''}`} onClick={() => { setEdit((e) => !e); setTab('my'); }} aria-label="Edit">{edit ? '✓' : '✎'}</button>
          </div>
        </div>

        <div className="circles">
          <div className="cw"><button className={`c ${ui.blackout ? 'hot' : ''}`} onClick={() => patch({ ui: { blackout: !ui.blackout } })} aria-label="Blackout"><Ic d={IC.moon} /></button>Blackout</div>
          <div className="cw"><button className={`c ${ui.blank ? '' : 'off'}`} onClick={() => patch({ ui: { blank: !ui.blank, cam: 0 } })} aria-label="Background only"><Ic d={IC.image} /></button>Background</div>
          <div className="cw"><button className="c" onClick={hideTags} aria-label="Hide tag"><Ic d={IC.tag} /></button>Hide tag</div>
          <div className="cw"><button className={`c ${ui.audio?.url ? '' : 'off'}`} onClick={() => patch({ ui: { audio: null } })} aria-label="Stop audio"><Ic d={IC.music} /></button>Stop audio</div>
          <div className="cw"><button className={`c ${ui.video?.url ? '' : 'off'}`} onClick={() => patch({ ui: { video: null } })} aria-label="Stop video"><Ic d={IC.film} /></button>Stop video</div>
          <div className="cw">
            <button
              className={`c ${p.isLive ? 'hot' : 'off'}`}
              onClick={() => {
                if (p.isLive && !window.confirm('লাইভ বন্ধ করবেন?')) return;
                patch({ isLive: !p.isLive });
              }}
              aria-label="Live"
            ><Ic d={IC.power} /></button>
            {p.isLive ? 'Stop live' : 'Go live'}
          </div>
        </div>

        <div className="lab">Slide</div>
        <div className="slides">
          <button className={`k ${idx <= 0 ? 'dis' : ''}`} onClick={() => idx > 0 && patch({ currentIndex: idx - 1, ui: { cam: 0, blank: false } })}>◂ Previous</button>
          <span className="mid">{items.length ? `${idx + 1} / ${items.length}` : '—'}</span>
          <button className={`k ${idx >= last ? 'dis' : ''}`} onClick={() => idx < last && patch({ currentIndex: idx + 1, ui: { cam: 0, blank: false } })}>Next ▸</button>
        </div>

        <div className="tabs">
          <button className={`tab ${tab === 'my' ? 'on' : ''}`} onClick={() => setTab('my')}>বাটন</button>
          <button className={`tab ${tab === 'tag' ? 'on' : ''}`} onClick={() => setTab('tag')}>Tag</button>
          <button className={`tab ${tab === 'audio' ? 'on' : ''}`} onClick={() => setTab('audio')}>Audio</button>
          <button className={`tab ${tab === 'video' ? 'on' : ''}`} onClick={() => setTab('video')}>Video</button>
        </div>

        {tab === 'tag' && secs.length > 0 && (
          <div className="chips">
            <button className={`chip ${sec === '' ? 'on' : ''}`} onClick={() => setSec('')}>সব</button>
            {secs.map((s) => <button key={s.id} className={`chip ${sec === s.id ? 'on' : ''}`} onClick={() => setSec(s.id)}>{s.name}</button>)}
            {hasUnsec && <button className={`chip ${sec === '_' ? 'on' : ''}`} onClick={() => setSec('_')}>অন্যান্য</button>}
          </div>
        )}

        <div className="keys">
          {tab === 'my' && (
            <RemoteBtns
              btns={(ui.remoteBtns || []) as RBtn[]}
              edit={edit}
              tags={tags.filter((x) => x.look !== 'act')}
              audios={audioList}
              videos={videoList}
              run={rb.run}
              onStart={rb.start}
              onStop={() => rb.stop(true)}
              onSave={(next) => patch({ ui: { remoteBtns: next } })}
              onAct={(k) => (k === 'prev' ? idx > 0 && patch({ currentIndex: idx - 1, ui: { cam: 0, blank: false } }) : idx < last && patch({ currentIndex: idx + 1, ui: { cam: 0, blank: false } }))}
            />
          )}
          {tab === 'tag' && shownTags.map(({ x, i }) => (
            <button key={i} className={`k ${same(x) ? 'on' : ''}`} onClick={() => tapTag(x)}>
              <span>{x.name}{x.sub ? <small>{x.sub}</small> : null}</span>
            </button>
          ))}
          {tab === 'tag' && shownTags.length === 0 && <div className="empty">কোনো ট্যাগ নেই। কন্ট্রোলারে ট্যাগ বানালে এখানে আসবে।</div>}

          {tab === 'audio' && audioList.map((it, i) => (
            <button key={i} className={`k ${ui.audio?.url === it.url ? 'on' : ''}`} onClick={() => startMedia('audio', it)}>{busy === it.url ? '…' : it.name}</button>
          ))}
          {tab === 'audio' && audioList.length === 0 && <div className="empty">কোনো অডিও নেই। কন্ট্রোলারে যোগ করলে এখানে আসবে।</div>}

          {tab === 'video' && videoList.map((it, i) => (
            <button key={i} className={`k ${ui.video?.url === it.url ? 'on' : ''}`} onClick={() => startMedia('video', it)}>{busy === it.url ? '…' : it.name}</button>
          ))}
          {tab === 'video' && videoList.length === 0 && <div className="empty">কোনো ভিডিও নেই। কন্ট্রোলারে যোগ করলে এখানে আসবে।</div>}
        </div>

        <div className="lab">Volume</div>
        <div className="volrow">
          <button className={`mute ${curVol > 0 ? '' : 'off'}`} onClick={toggleMute} aria-label="Mute"><Ic d={curVol > 0 ? IC.speaker : IC.muted} s={24} /></button>
          <div className="vol">
            <div className="fill" style={{ width: `${volShown}%` }} />
            <div className="num">{volShown}</div>
            <input
              type="range"
              min={0}
              max={100}
              value={volShown}
              onChange={(e) => {
                const v = Number(e.target.value) / 100;
                volRef.current = v;
                setVolLocal(v);
                const n = Date.now();
                if (n - lastVol.current > 250) {
                  lastVol.current = n;
                  sendVol(v);
                }
              }}
              onPointerUp={endVol}
              onKeyUp={endVol}
              aria-label="Volume"
            />
          </div>
        </div>

        <div className="np">{M ? `${mk === 'audio' ? '🎵' : '🎬'} ${M.name || ''}  ${fmt(pos)}${M.dur ? ' / ' + fmt(M.dur) : ''}` : ''}</div>
        <div className="media">
          <button className={`mb dim ${M ? '' : 'off'}`} onClick={() => jump(-10)}>−10s</button>
          <button className={`mb big ${M ? '' : 'off'}`} onClick={() => M && (ended ? updM({ off: 0, playing: true }) : updM({ playing: true }))} aria-label="Play">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z" /></svg>
          </button>
          <button className={`mb big ${M ? '' : 'off'}`} onClick={() => M && updM({ playing: false })} aria-label="Pause">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#fff"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
          </button>
          <button className={`mb dim ${M ? '' : 'off'}`} onClick={() => jump(10)}>+10s</button>
        </div>
        {err && <div className="err">{err}</div>}
      </div>
      <RemotePlayer
        M={M}
        mk={mk}
        pos={pos}
        vol={volShown}
        onPlay={() => M && (ended ? updM({ off: 0, playing: true }) : updM({ playing: true }))}
        onPause={() => M && updM({ playing: false })}
        onJump={jump}
        onStop={() => mk && patch({ ui: { [mk]: null } })}
        onVol={(v) => {
          volRef.current = v;
          setVolLocal(v);
          const n = Date.now();
          if (n - lastVol.current > 250) {
            lastVol.current = n;
            sendVol(v);
          }
        }}
        onVolEnd={endVol}
      />
    </main>
  );
}
