'use client';
import { useEffect, useState } from 'react';

type L = { name: string; sub: string; on: boolean; n: number };

export default function LowerThird({ l }: { l?: L }) {
  const [cur, setCur] = useState<L | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (l && l.on && l.name) {
      setCur(l);
      setLeaving(false);
      return;
    }
    setLeaving(true);
    const t = setTimeout(() => setCur(null), 700);
    return () => clearTimeout(t);
  }, [l?.on, l?.name, l?.sub, l?.n]);

  if (!cur) return null;

  return (
    <div key={cur.n} className={`lt3 ${leaving ? 'lt3out' : ''}`}>
      <style>{`
        .lt3{position:absolute;left:4%;bottom:14%;z-index:20;display:flex;align-items:stretch;font-family:"Hind Siliguri","Noto Sans Bengali",sans-serif;filter:drop-shadow(0 6px 18px rgba(0,0,0,.45));pointer-events:none}
        .lt3 .bar{width:8px;background:linear-gradient(#f5c04a,#e8913a);transform-origin:top;animation:lt3bar .5s ease-out both}
        .lt3 .box{background:rgba(10,14,30,.9);padding:12px 28px 12px 20px;border-radius:0 12px 12px 0;animation:lt3in .75s cubic-bezier(.2,.8,.2,1) .15s both}
        .lt3 .nm{font-size:clamp(18px,3.2vw,44px);font-weight:700;color:#fff;line-height:1.2}
        .lt3 .sb{font-size:clamp(13px,2vw,28px);color:#f5c04a;margin-top:2px}
        .lt3out{animation:lt3out .6s ease-in both}
        @keyframes lt3bar{from{transform:scaleY(0)}to{transform:scaleY(1)}}
        @keyframes lt3in{from{opacity:0;transform:translateX(-40px);clip-path:inset(0 100% 0 0)}to{opacity:1;transform:none;clip-path:inset(0 0 0 0)}}
        @keyframes lt3out{to{opacity:0;transform:translateX(-40px)}}
      `}</style>
      <div className="bar" />
      <div className="box">
        <div className="nm">{cur.name}</div>
        {cur.sub && <div className="sb">{cur.sub}</div>}
      </div>
    </div>
  );
}
