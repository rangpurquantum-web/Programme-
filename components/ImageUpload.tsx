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
      {!busy && msg && <p className="note">{msg}</p>}
    </>
  );
}
