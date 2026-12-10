'use client';
import { useEffect, useRef, useState } from 'react';

const W = 1280;
const H = 720;

export default function ControlPreview({ id }: { id: string }) {
  const [open, setOpen] = useState(true);
  const [big, setBig] = useState(false);
  const [top, setTop] = useState(64);
  const [scale, setScale] = useState(0.2);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      setOpen(localStorage.getItem('pf-pv') !== '0');
    } catch {}
    const h = document.querySelector('.ctl .top') as HTMLElement | null;
    if (h) setTop(h.offsetHeight);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / W);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, big]);

  function toggleOpen() {
    setOpen((o) => {
      try {
        localStorage.setItem('pf-pv', o ? '0' : '1');
      } catch {}
      return !o;
    });
  }

  return (
    <div style={{ position: 'sticky', top, zIndex: 4, background: '#0b1020', borderBottom: '1px solid #1d2748', padding: '8px 14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: open ? 6 : 0 }}>
        <span style={{ flex: 1, fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase', color: '#8b95b8' }}>
          Output preview{open ? ' · tap to resize' : ''}
        </span>
        <button
          onClick={toggleOpen}
          style={{ border: 0, borderRadius: 99, padding: '5px 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer', background: '#1b2340', color: '#fff' }}
        >
          {open ? 'Hide' : 'Show'}
        </button>
      </div>
      {open && (
        <div
          ref={box}
          onClick={() => setBig((b) => !b)}
          style={{ position: 'relative', width: big ? '100%' : '55%', margin: '0 auto', aspectRatio: '16 / 9', background: '#000', borderRadius: 10, overflow: 'hidden', border: '1px solid #1d2748', cursor: 'pointer' }}
        >
          <iframe
            src={`/live/${id}?mon=1&pv=1`}
            title="Output preview"
            tabIndex={-1}
            style={{ position: 'absolute', top: 0, left: 0, width: W, height: H, border: 0, transform: `scale(${scale})`, transformOrigin: '0 0', pointerEvents: 'none' }}
          />
        </div>
      )}
    </div>
  );
}
