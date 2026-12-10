'use client';
import { useEffect, useState } from 'react';
import { uploadToCloudinary } from '@/lib/cloudinaryUpload';

type Item = { name: string; url: string };
type Lib = { id: string; url: string; kind: string; name: string };

const CSS = `
.ma-ov{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.7);display:flex;align-items:flex-end;justify-content:center}
.ma-card{width:100%;max-width:520px;max-height:92vh;overflow:auto;background:#141b34;color:#fff;border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
.ma-card h3{margin:0 0 12px;font-size:18px}
.ma-card label.l{display:block;font-size:12px;color:#8b95b8;margin:10px 0 4px}
.ma-card input[type=text]{width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #2a3560;background:#0b1020;color:#fff;font:inherit;font-size:16px}
.ma-row{display:flex;gap:8px;align-items:center;margin-top:8px}
.ma-btn{all:unset;box-sizing:border-box;cursor:pointer;padding:12px 16px;border-radius:12px;background:#1b2340;color:#fff;font-weight:600;font-size:15px;text-align:center;-webkit-tap-highlight-color:transparent}
.ma-btn.p{background:linear-gradient(135deg,#f5c04a,#e8913a);color:#111}
.ma-btn.d{background:#3a1620;color:#ff9aa8}
.ma-btn.sm{padding:8px 12px;font-size:14px}
.ma-btn[aria-disabled=true]{opacity:.4;pointer-events:none}
.ma-act{display:flex;gap:8px;margin-top:16px}
.ma-act .ma-btn{flex:1}
.ma-note{font-size:13px;color:#8b95b8;margin:8px 0 0}
.ma-err{font-size:13px;color:#ff9aa8;margin:8px 0 0}
.ma-lib{max-height:200px;overflow:auto;display:grid;gap:6px;margin-top:8px}
.ma-lib > div{display:flex;align-items:center;gap:8px;background:#0b1020;border-radius:10px;padding:6px 8px}
.ma-lib span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}
`;

export default function MediaAddModal({
  kind,
  init,
  onSave,
  onDelete,
  onClose,
}: {
  kind: 'audio' | 'video';
  init: Item | null;
  onSave: (it: Item) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(init?.name || '');
  const [url, setUrl] = useState(init?.url || '');
  const [pct, setPct] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const [libOpen, setLibOpen] = useState(false);
  const [lib, setLib] = useState<Lib[]>([]);
  const uploading = pct !== null;

  useEffect(() => {
    if (!libOpen) return;
    fetch('/api/media', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : []))
      .then((j) => setLib((j || []).filter((m: Lib) => m.kind === kind)))
      .catch(() => {});
  }, [libOpen, kind]);

  const base = (n: string) => String(n || '').replace(/\.[^.]+$/, '');

  async function pick(file?: File) {
    if (!file) return;
    setErr('');
    setPct(0);
    try {
      const u = await uploadToCloudinary(file, (n) => setPct(n));
      setUrl(u);
      if (!name.trim()) setName(base(file.name));
      fetch('/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: u, kind, name: file.name }),
      }).catch(() => {});
    } catch (e) {
      setErr('Upload failed: ' + (e as Error).message);
    } finally {
      setPct(null);
    }
  }

  function save() {
    const u = url.trim();
    if (!u) {
      setErr('Add a link or upload a file.');
      return;
    }
    onSave({ name: name.trim() || (kind === 'audio' ? 'Audio' : 'Video'), url: u });
  }

  const word = kind === 'audio' ? 'audio' : 'video';

  return (
    <div className="ma-ov" onClick={uploading ? undefined : onClose}>
      <style>{CSS}</style>
      <div className="ma-card" onClick={(e) => e.stopPropagation()}>
        <h3>{init ? `Edit ${word}` : `Add ${word}`}</h3>

        <label className="l">Name (shown on the button)</label>
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} />

        <label className="l">{kind === 'audio' ? 'Audio' : 'Video'} link</label>
        <input type="text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a link, or upload / pick below" />

        <div className="ma-row">
          <label className="ma-btn sm" style={{ cursor: 'pointer' }}>
            {uploading ? `Uploading ${pct}%` : 'Upload file'}
            <input type="file" accept={`${kind}/*`} hidden disabled={uploading} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          <button className="ma-btn sm" onClick={() => setLibOpen((o) => !o)}>{libOpen ? 'Hide uploaded' : 'Pick uploaded'}</button>
        </div>

        {libOpen && (
          <div className="ma-lib">
            {lib.length === 0 && <p className="ma-note">No uploaded {word} files yet.</p>}
            {lib.map((m) => (
              <div key={m.id}>
                <span>{m.name || m.url}</span>
                <button
                  className="ma-btn sm"
                  onClick={() => {
                    setUrl(m.url);
                    if (!name.trim() && m.name) setName(base(m.name));
                    setLibOpen(false);
                  }}
                >
                  Use
                </button>
              </div>
            ))}
          </div>
        )}

        {err && <p className="ma-err">{err}</p>}

        <div className="ma-act">
          <button className="ma-btn" onClick={onClose} aria-disabled={uploading}>Cancel</button>
          {onDelete && <button className="ma-btn d" onClick={onDelete} aria-disabled={uploading}>Delete</button>}
          <button className="ma-btn p" onClick={save} aria-disabled={uploading}>Save</button>
        </div>
      </div>
    </div>
  );
}
