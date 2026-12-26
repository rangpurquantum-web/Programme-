'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

// per-video switch: black screen behind the video on or off (remembered for that video)
export default function VideoBg() {
  const { id } = useParams<{ id: string }>();
  const [ui, setUi] = useState<any>({});
  useEffect(() => {
    if (!id) return;
    const load = async () => {
      try {
        const r = await fetch(`/api/programs/${id}`, { cache: 'no-store' });
        if (r.ok) setUi((await r.json()).ui || {});
      } catch {}
    };
    load();
    const h = setInterval(load, 1500);
    return () => clearInterval(h);
  }, [id]);
  const url: string = ui.video?.url;
  if (!url) return null;
  const clear = !!ui.clearVideos?.[url];
  async function toggle() {
    const next = { ...(ui.clearVideos || {}), [url]: !clear };
    setUi({ ...ui, clearVideos: next });
    await fetch(`/api/programs/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ui: { clearVideos: next } }) }).catch(() => {});
  }
  return (
    <button onClick={toggle} style={{ position: 'fixed', top: 8, left: '50%', transform: 'translateX(-50%)', zIndex: 100, padding: '6px 14px', borderRadius: 99, border: '1px solid #555', background: clear ? '#4a46e0' : '#111', color: '#fff', fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap' }}>
      ভিডিওর কালো পর্দা: {clear ? 'বন্ধ' : 'চালু'}
    </button>
  );
}
