'use client';
import { useEffect, useState } from 'react';
import type { SyntheticEvent } from 'react';

const KEY = 'pf_web_saved';
type Item = { n: string; u: string };

const AUDIO_EXT = /\.(mp3|m4a|wav|ogg|aac|opus|flac)(\?|#|$)/i;
const VIDEO_EXT = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;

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

// Nextcloud পাবলিক শেয়ার লিংক -> সরাসরি ফাইলের লিংক
function ncDownload(u: string): string | null {
  try {
    const x = new URL(u);
    const m = /^(.*?)\/(?:index\.php\/)?s\/([A-Za-z0-9]+)/.exec(x.pathname);
    if (!m) return null;
    return x.origin + m[1] + '/index.php/s/' + m[2] + '/download';
  } catch {}
  return null;
}

export default function WebTab({ ui, patch, skew }: { ui: any; patch: (b: any) => any; skew: number }) {
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [direct, setDirect] = useState(false);
  const [asVideo, setAsVideo] = useState(false);
  const [bad, setBad] = useState(false);
  const [saved, setSaved] = useState<Item[]>([]);
  const [name, setName] = useState('');
  const [toLive, setToLive] = useState(true);
  const [localMute, setLocalMute] = useState(false);

  useEffect(() => {
    try {
      const j = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (Array.isArray(j)) setSaved(j);
    } catch {}
  }, []);

  const store = (l: Item[]) => {
    setSaved(l);
    try {
      localStorage.setItem(KEY, JSON.stringify(l));
    } catch {}
  };
  const openUrl = (u: string) => {
    setText(u);
    setAsVideo(VIDEO_EXT.test(u));
    setBad(false);
    setDirect(false);
    setUrl(u);
  };
  const go = () => {
    const t = text.trim();
    if (t) openUrl(/^https?:\/\//i.test(t) ? t : 'https://' + t);
  };
  const save = () => {
    if (!url) return;
    store([...saved.filter((s) => s.u !== url), { n: name.trim() || url, u: url }]);
    setName('');
  };

  const emb = url ? embedOf(url) : null;
  const nc = url && !emb ? ncDownload(url) : null;
  const file = nc || (url && !emb && (AUDIO_EXT.test(url) || VIDEO_EXT.test(url)) ? url : null);
  const viaProxy = !!url && !emb && !file && !direct;
  const src = emb || (direct ? url : '/api/proxy?url=' + encodeURIComponent(url));
  const box = { width: '100%', boxSizing: 'border-box' as const, padding: 12, fontSize: 16, borderRadius: 10, border: '1px solid #2a3560', background: '#0b1020', color: '#fff', marginBottom: 8 };
  const lnk = { display: 'block', color: '#f5c04a', marginBottom: 8 };
  const isSaved = saved.some((s) => s.u === url);
  const onAir = !!(ui?.audio?.web || ui?.video?.web);

  const kind = asVideo ? 'video' : 'audio';
  const other = asVideo ? 'audio' : 'video';
  const cur = ui?.[kind];
  const same = !!file && cur?.url === file;
  const rawVol = same ? cur.vol : ui?.[kind + 'Vol'];
  const vol: number = typeof rawVol === 'number' ? rawVol : 1;
  // ১০০% এর বেশি সাউন্ড শুধু Cloudinary ফাইলে সম্ভব
  const maxVol = file && file.includes('res.cloudinary.com') ? 3 : 1;

  // এখানকার প্লেয়ারের অবস্থা লাইভ স্ক্রিনে পাঠায়
  const send = (e: SyntheticEvent<HTMLMediaElement>) => {
    const el = e.currentTarget;
    if (!toLive || !file) return;
    if (!same && el.paused) return;
    patch({
      ui: {
        [kind]: {
          url: file,
          name: saved.find((s) => s.u === url)?.n || (asVideo ? 'Web ভিডিও' : 'Web অডিও'),
          dur: isFinite(el.duration) ? Math.ceil(el.duration) : 0,
          playing: !el.paused,
          off: el.currentTime,
          at: Date.now() + skew,
          vol,
          n: same ? cur.n : Date.now(),
          loop: false,
          web: true,
        },
        ...(ui?.[other]?.web ? { [other]: null } : {}),
      },
    });
  };

  const setVol = (v: number) => {
    const n = Math.max(0, Math.min(maxVol, Math.round(v * 10) / 10));
    patch({ ui: { [kind + 'Vol']: n, ...(same ? { [kind]: { ...cur, vol: n } } : {}) } });
  };

  const stopLive = () => {
    patch({ ui: { ...(ui?.audio?.web ? { audio: null } : {}), ...(ui?.video?.web ? { video: null } : {}) } });
  };

  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="ওয়েবসাইটের ঠিকানা" style={box} />
      <button className="b s" style={{ width: '100%', marginBottom: 8 }} onClick={go}>খুলুন</button>

      {onAir && (
        <button className="b s d" style={{ width: '100%', marginBottom: 8 }} onClick={stopLive}>⏹ লাইভ থেকে বন্ধ করুন</button>
      )}

      {saved.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ color: '#8b95b8', fontSize: 14, marginBottom: 6 }}>সেভ করা লিংক</div>
          {saved.map((s) => (
            <div key={s.u} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
              <button className="b s" style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} onClick={() => openUrl(s.u)}>
                {s.n}
              </button>
              <button className="b s" style={{ width: 44 }} onClick={() => store(saved.filter((x) => x.u !== s.u))}>✕</button>
            </div>
          ))}
        </div>
      )}

      {url && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={isSaved ? 'সেভ করা আছে (নাম বদলাতে লিখুন)' : 'নাম দিন (ঐচ্ছিক)'} style={{ ...box, marginBottom: 0, flex: 1 }} />
          <button className="b s" style={{ whiteSpace: 'nowrap' }} onClick={save}>সেভ</button>
        </div>
      )}

      {file && (
        <>
          <button className={`b s ${toLive ? 'on' : ''}`} style={{ width: '100%', marginBottom: 8 }} onClick={() => setToLive(!toLive)}>
            📡 লাইভে পাঠানো: {toLive ? 'ON' : 'OFF'}
          </button>
          {asVideo ? (
            <video key={'v' + file} src={file} muted={localMute} controls playsInline onPlay={send} onPause={send} onSeeked={send} onError={() => setBad(true)} style={{ width: '100%', borderRadius: 12, background: '#000', marginBottom: 8 }} />
          ) : (
            <audio key={'a' + file} src={file} muted={localMute} controls preload="metadata" onPlay={send} onPause={send} onSeeked={send} onError={() => setBad(true)} style={{ width: '100%', marginBottom: 8 }} />
          )}
          {bad && <div style={{ color: '#ff8a8a', marginBottom: 8 }}>ফাইল চালানো যায়নি। শেয়ারে পাসওয়ার্ড থাকতে পারে, বা এটা ফোল্ডার শেয়ার।</div>}
          <button className={`b s ${localMute ? 'on' : ''}`} style={{ width: '100%', marginBottom: 8 }} onClick={() => setLocalMute(!localMute)}>
            {localMute ? '🔇 এই ডিভাইসে মিউট আছে' : '🔈 এই ডিভাইসে মিউট করুন'}
          </button>
          <div style={{ color: '#8b95b8', fontSize: 14, marginBottom: 6 }}>লাইভ ভলিউম {Math.round(vol * 100)}%</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 8 }}>
            <button className="b s" onClick={() => setVol(vol - 0.1)}>🔉 কমান</button>
            <button className={`b s ${vol === 0 ? 'on' : ''}`} onClick={() => setVol(vol === 0 ? 1 : 0)}>{vol === 0 ? 'আনমিউট' : 'লাইভ মিউট'}</button>
            <button className="b s" onClick={() => setVol(vol + 0.1)}>🔊 বাড়ান</button>
          </div>
          <button className="b s" style={{ width: '100%', marginBottom: 8 }} onClick={() => { setBad(false); setAsVideo(!asVideo); }}>
            {asVideo ? 'অডিও প্লেয়ারে চালান' : 'ভিডিও প্লেয়ারে চালান'}
          </button>
          <a href={file} target="_blank" rel="noreferrer" style={lnk}>ফাইল ডাউনলোড করুন</a>
          <a href={url} target="_blank" rel="noreferrer" style={lnk}>ব্রাউজারে পেজ খুলুন</a>
        </>
      )}

      {url && !file && (
        <>
          <button className="b s" style={{ width: '100%', marginBottom: 8 }} onClick={() => setDirect(!direct)}>
            {direct ? 'প্রক্সি মোডে খুলুন' : 'সরাসরি মোডে খুলুন'}
          </button>
          <a href={url} target="_blank" rel="noreferrer" style={lnk}>পেজ না এলে এখানে চেপে ব্রাউজারে খুলুন</a>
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
