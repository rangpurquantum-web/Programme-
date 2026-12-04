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
        .lt3{position:absolute;left:0;bottom:9%;z-index:20;max-width:72%;pointer-events:none;font-family:"Hind Siliguri","Noto Sans Bengali",sans-serif;animation:lt3slide .85s cubic-bezier(.16,.84,.3,1) both}
        .lt3out{animation:lt3away .6s ease-in both}
        .lt3 .glow{position:absolute;left:-8%;top:-45%;width:135%;height:190%;background:radial-gradient(ellipse at 30% 50%,rgba(245,192,74,.6),rgba(232,145,58,.28) 45%,transparent 72%);filter:blur(38px);z-index:-1}
        .lt3 .glass{position:relative;display:flex;align-items:stretch;background:linear-gradient(90deg,rgba(10,14,30,.8),rgba(10,14,30,.5));-webkit-backdrop-filter:blur(22px) saturate(1.4);backdrop-filter:blur(22px) saturate(1.4);border-radius:0 30px 30px 0;box-shadow:0 12px 44px rgba(0,0,0,.45);overflow:hidden}
        .lt3 .bar{width:14px;flex:none;background:linear-gradient(#f5c04a,#e8913a)}
        .lt3 .txt{padding:clamp(16px,2.4vw,34px) clamp(28px,4vw,64px) clamp(16px,2.4vw,34px) clamp(20px,3vw,44px)}
        .lt3 .nm{font-size:clamp(26px,5vw,72px);font-weight:700;color:#fff;line-height:1.15;animation:lt3up .6s ease-out .35s both}
        .lt3 .sb{font-size:clamp(16px,2.6vw,38px);color:#f5c04a;margin-top:6px;animation:lt3up .6s ease-out .5s both}
        @keyframes lt3slide{from{transform:translateX(-105%);opacity:0}to{transform:none;opacity:1}}
        @keyframes lt3away{to{transform:translateX(-105%);opacity:0}}
        @keyframes lt3up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
      `}</style>
      <div className="glow" />
      <div className="glass">
        <div className="bar" />
        <div className="txt">
          <div className="nm">{cur.name}</div>
          {cur.sub && <div className="sb">{cur.sub}</div>}
        </div>
      </div>
    </div>
  );
}
