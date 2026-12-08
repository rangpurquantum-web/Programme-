'use client';
import { useEffect, useState } from 'react';
import CameraView from '@/components/CameraView';

type B = { cam?: number; on?: boolean; pos?: string; size?: string };

const D: Record<string, string> = { s: '18vmin', m: '26vmin', l: '36vmin' };
const POS: Record<string, any> = {
  tl: { top: '6%', left: '4%' },
  tr: { top: '6%', right: '4%' },
  bl: { bottom: '10%', left: '4%' },
  br: { bottom: '10%', right: '4%' },
  c: { top: '50%', left: '50%', transform: 'translate(-50%,-50%)' },
};

const CSS = `
.cb-w{position:absolute;z-index:15;pointer-events:none}
.cb-c{position:relative;border-radius:50%;overflow:hidden;background:#000;box-shadow:0 0 0 .8vmin rgba(255,255,255,.92),0 0 0 1.4vmin rgba(245,192,74,.55),0 1.6vmin 5vmin rgba(0,0,0,.5);animation:cbIn .6s cubic-bezier(.3,1.5,.5,1) both}
.cb-out .cb-c{animation:cbOut .45s ease-in both}
.cb-c>*{position:absolute!important;inset:0!important;width:100%!important;height:100%!important}
.cb-c video,.cb-c canvas{width:100%!important;height:100%!important;object-fit:cover!important}
@keyframes cbIn{from{opacity:0;transform:scale(.1)}to{opacity:1;transform:scale(1)}}
@keyframes cbOut{to{opacity:0;transform:scale(.1)}}
`;

export default function CamBubble({ b, show }: { b?: B | null; show: boolean }) {
  const want = !!(b && b.on && b.cam && show);
  const [cur, setCur] = useState<B | null>(null);
  const [leaving, setLeaving] = useState(false);
  const sig = (b ? JSON.stringify(b) : '') + (show ? '1' : '0');

  useEffect(() => {
    if (want && b) {
      setCur(b);
      setLeaving(false);
      return;
    }
    setLeaving(true);
    const t = setTimeout(() => setCur(null), 500);
    return () => clearTimeout(t);
  }, [sig]);

  if (!cur || !cur.cam) return null;
  const d = D[cur.size || 'm'] || D.m;

  return (
    <div className={`cb-w${leaving ? ' cb-out' : ''}`} style={POS[cur.pos || 'br'] || POS.br}>
      <style>{CSS}</style>
      <div className="cb-c" key={cur.cam} style={{ width: d, height: d }}>
        <CameraView cam={cur.cam} sound={false} />
      </div>
    </div>
  );
}
