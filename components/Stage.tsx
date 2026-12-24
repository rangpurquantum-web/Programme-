'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

export default function Stage({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const live = path === '/' || path.startsWith('/live/');
  const [box, setBox] = useState<{ src: string; s: number; x: number; y: number } | 'direct' | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!live) return;
    if (window.self !== window.top) return setBox('direct');
    const src = window.location.href;
    const fit = () => {
      const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
      setBox({ src, s, x: (window.innerWidth - 1920 * s) / 2, y: (window.innerHeight - 1080 * s) / 2 });
    };
    const key = (e: KeyboardEvent) => frame.current?.contentWindow?.dispatchEvent(new KeyboardEvent('keydown', { key: e.key }));
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('resize', fit); window.removeEventListener('keydown', key); };
  }, [live]);

  if (!live || box === 'direct') return <>{children}</>;
  if (!box) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#000', overflow: 'hidden' }}>
      <iframe ref={frame} src={box.src} title="screen" allow="autoplay; fullscreen; camera; microphone"
        style={{ position: 'absolute', left: box.x, top: box.y, width: 1920, height: 1080, border: 0, transform: `scale(${box.s})`, transformOrigin: '0 0' }} />
    </div>
  );
}
