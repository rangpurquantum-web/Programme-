'use client';
import { useEffect, useState } from 'react';

const KEY = 'pf_web_saved';
type Item = { n: string; u: string };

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

// ফাইলের দৈর্ঘ্য বের করে (লাইভ প্লেয়ারের জন্য)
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

export default function WebTab({ ui, patch, skew = 0 }: { ui?: any; patch?: (b: any) => any; skew?: number }) {
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [direct, setDirect] = useState(false);
  const [asVideo, setAsVideo] = useState(false);
  const [bad, setBad] = useState(false);
  const [saved, setSaved] = useState<Item[]>([]);
  const [name, setName] = useState('');
  const [sent, setSent] = useState('');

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
    setAsVideo(false);
    setBad(false);
    setDirect(false);
    setSent('');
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
  const viaProxy = !!url && !emb && !nc && !direct;
  const src = emb || (direct ? url : '/api/proxy?url=' + encodeURIComponent(url));
  const box = { width: '100%', boxSizing: 'border-box' as const, padding: 12, fontSize: 16, borderRadius: 10, border: '1px solid #2a3560', background: '#0b1020', color: '#fff', marginBottom: 8 };
  const lnk = { display: 'block', color: '#f5c04a', marginBottom: 8 };
  const isSaved = saved.some((s) => s.u === url);

  const kind: 'audio' | 'video' = asVideo ? 'video' : 'audio';
  async function sendLive() {
    if (!patch || !nc) return;
    setSent('…');
    const dur = await probe(nc, kind);
    const cur = ui?.[kind];
    const vol = cur?.url && typeof cur.vol === 'number' ? cur.vol : typeof ui?.[kind + 'Vol'] === 'number' ? ui[kind + 'Vol'] : 1;
    await patch({ ui: { [kind]: { url: nc, name: name.trim() || (kind === 'video' ? 'Web video' : 'Web audio'), dur: Math.ceil(dur), playing: true, off: 0, at: Date.now() + skew, vol, n: Date.now(), loop: false } } });
    setSent('✓ লাইভে চলছে');
  }
  async function addList() {
    if (!patch || !nc) return;
    const key = kind === 'video' ? 'videoList' : 'audioList';
    const list: any[] = ui?.[key] || [];
    if (list.some((x) => x.url === nc)) {
      setSent('আগে থেকেই তালিকায় আছে');
      return;
    }
    await patch({ ui: { [key]: [...list, { name: name.trim() || (kind === 'video' ? 'Web video' : 'Web audio'), url: nc }] } });
    setSent('✓ ' + (kind === 'video' ? 'Video' : 'Audio') + ' তালিকায় সেভ হয়েছে, রিমোটেও আসবে');
  }

  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} placeholder="ওয়েবসাইটের ঠিকানা" style={box} />
      <button className="b s" style={{ width: '100%', marginBottom: 8 }} onClick={go}>খুলুন</button>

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

      {url && nc && (
        <>
          {asVideo ? (
            <video key={'v' + nc} src={nc} controls playsInline onError={() => setBad(true)} style={{ width: '100%', borderRadius: 12, background: '#000', marginBottom: 8 }} />
          ) : (
            <audio key={'a' + nc} src={nc} controls preload="metadata" onError={() => setBad(true)} style={{ width: '100%', marginBottom: 8 }} />
          )}
          {bad && <div style={{ color: '#ff8a8a', marginBottom: 8 }}>ফাইল চালানো যায়নি। শেয়ারে পাসওয়ার্ড থাকতে পারে, বা এটা ফোল্ডার শেয়ার।</div>}
          <button className="b s" style={{ width: '100%', marginBottom: 8 }} onClick={() => { setBad(false); setAsVideo(!asVideo); }}>
            {asVideo ? 'অডিও প্লেয়ারে চালান' : 'ভিডিও প্লেয়ারে চালান'}
          </button>
          {patch && (
            <>
              <button className="b s" style={{ width: '100%', marginBottom: 8 }} onClick={sendLive}>📡 লাইভে চালান</button>
              <button className="b s" style={{ width: '100%', marginBottom: 8 }} onClick={addList}>➕ {asVideo ? 'ভিডিও' : 'অডিও'} তালিকায় সেভ করুন</button>
              {sent && <div style={{ color: '#7be0a0', marginBottom: 8 }}>{sent}</div>}
            </>
          )}
          <a href={nc} target="_blank" rel="noreferrer" style={lnk}>ফাইল ডাউনলোড করুন</a>
          <a href={url} target="_blank" rel="noreferrer" style={lnk}>ব্রাউজারে পেজ খুলুন</a>
        </>
      )}

      {url && !nc && (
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
