'use client';
// @ts-nocheck
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { useLive } from '@/lib/sadakayon/live';
import { PresetView, viewCss, wrapHtml } from '@/lib/sadakayon/view';

export default function Display() {
  const { key } = useParams();
  const { d, pos, send } = useLive(key as string, 1000);
  const [on, setOn] = useState(false);
  const au = useRef<HTMLAudioElement>(null);

  const st = d?.state;
  const s = d?.sections?.[st?.index || 0];

  // অডিও সিঙ্ক: কন্ট্রোলারের অবস্থা অনুযায়ী চালানো/থামানো, দেরিতে এলে মাঝখান থেকে
  useEffect(() => {
    const a = au.current;
    if (!a || !s?.audioUrl || !on || !st) return;
    if (st.playing) {
      const p = pos();
      if (Math.abs(a.currentTime - p) > 1.5) a.currentTime = p;
      if (a.paused) a.play().catch(() => {});
    } else {
      if (!a.paused) a.pause();
      if (Math.abs(a.currentTime - st.pos) > 0.5) a.currentTime = st.pos;
    }
  }, [d, on]);

  if (!d) return <div style={{ padding: 20 }}>লোড হচ্ছে…</div>;

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#fffaf5', overflow: 'hidden' }}>
      <style>{viewCss}</style>
      {s &&
        (typeof s.html === 'string' ? (
          <iframe
            key={s.id + ':' + st.index}
            srcDoc={wrapHtml(s.html)}
            sandbox="allow-scripts"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
          />
        ) : (
          <PresetView key={s.id + ':' + st.index} s={s} />
        ))}
      {s?.audioUrl && <audio key={s.id} ref={au} src={s.audioUrl} onEnded={() => send({ action: 'ended', index: st.index })} />}
      {!on && (
        <button
          onClick={() => setOn(true)}
          style={{ position: 'absolute', bottom: 12, right: 12, opacity: 0.45, padding: '8px 12px', borderRadius: 8, border: 0 }}
        >
          🔊 সাউন্ড চালু করুন
        </button>
      )}
    </div>
  );
}
