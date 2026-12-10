'use client';
import { useRef, useState } from 'react';
import { uploadToCloudinary } from '@/lib/cloudinaryUpload';

type Slide = { title: string; text: string; image: string };

// Uploads photos from the phone and adds each one as a slide.
export default function ImageUpload({ onDone }: { onDone: (slides: Slide[]) => void }) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  const [link, setLink] = useState('');
  const [list, setList] = useState<{ id: string; url: string; kind: string; name: string }[] | null>(null);

  function addLink() {
    const image = link.trim();
    if (!/^https?:\/\//.test(image)) { setMsg('সঠিক লিংক দিন (https://...)'); return; }
    done.current([{ title: 'ছবি', text: '', image }]);
    setLink('');
    setMsg('ছবি যোগ হয়েছে');
  }
  async function showLinks() {
    if (list) { setList(null); return; }
    try {
      const all = await (await fetch('/api/media', { cache: 'no-store' })).json();
      setList(all.filter((m: any) => m.kind === 'image'));
    } catch { setMsg('তালিকা আনা গেল না'); }
  }
  function copy(url: string) {
    navigator.clipboard.writeText(url).then(() => setMsg('লিংক কপি হয়েছে'), () => setMsg('কপি হলো না'));
  }

  async function pick(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    const slides: Slide[] = [];
    let error = '';
    for (let i = 0; i < files.length; i++) {
      try {
        const url = await uploadToCloudinary(files[i], (n) => setMsg(`Uploading ${i + 1}/${files.length}: ${n}%`));
        slides.push({ title: files[i].name.replace(/\.[^.]+$/, ''), text: '', image: url.replace('/upload/', '/upload/w_1600,c_limit,q_auto,f_jpg/') });
        fetch('/api/media', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url, kind: 'image', name: files[i].name }) }).catch(() => {});
      } catch (e: any) {
        error = e?.message || 'Upload failed';
      }
    }
    if (slides.length) done.current(slides);
    setMsg(error || `${slides.length} ছবি যোগ হয়েছে`);
    setBusy(false);
  }

  return (
    <>
      <label className="b s" style={{ display: 'block', textAlign: 'center', marginBottom: 10 }}>
        {busy ? msg : '🖼️ ছবি আপলোড করুন'}
        <input type="file" accept="image/*" multiple hidden disabled={busy} onChange={(e) => { const f = Array.from(e.target.files || []); e.target.value = ''; pick(f); }} />
      </label>
      <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="ছবির লিংক পেস্ট করুন" style={{ width: '100%', boxSizing: 'border-box', padding: 12, fontSize: 16, borderRadius: 10, border: '1px solid #2a3560', background: '#0b1020', color: '#fff', marginBottom: 8 }} />
      <div className="g2" style={{ marginBottom: 10 }}>
        <button className="b s" onClick={addLink}>লিংক থেকে যোগ</button>
        <button className="b s" onClick={showLinks}>{list ? 'তালিকা বন্ধ' : '🔗 ছবির লিংক নিন'}</button>
      </div>
      {list?.map((m) => (
        <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <img src={m.url} alt="" style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 8 }} />
          <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</span>
          <button className="b s" onClick={() => copy(m.url)}>Copy</button>
        </div>
      ))}
      {list && !list.length && <p className="note">কোনো আপলোড করা ছবি নেই</p>}
      {!busy && msg && <p className="note">{msg}</p>}
    </>
  );
}
