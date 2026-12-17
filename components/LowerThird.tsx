'use client';
import { parseFont } from '@/lib/gfont';
import { useEffect, useState } from 'react';
import CodeTag from './CodeTag';
import { pickTag } from './MoreTags';

export type L = {
  name: string; sub?: string; details?: string; showDetails?: boolean;
  size?: string; pos?: string; side?: string; theme?: string;
  style?: string; anim?: string; blur?: number; glow?: boolean;
  on: boolean; n: number;
};

const K: Record<string, number> = { s: 0.6, m: 0.8, l: 1, xl: 1.3 };
const W: Record<string, string> = { s: '55%', m: '62%', l: '72%', xl: '88%' };
const T: Record<string, [string, string]> = {
  gold: ['#f5c04a', '#e8913a'],
  green: ['#4ade80', '#16a34a'],
  blue: ['#60a5fa', '#2563eb'],
  red: ['#f87171', '#dc2626'],
  white: ['#ffffff', '#cbd5e1'],
};

const CSS = `
.lt3w{position:absolute;z-index:20;max-width:var(--mw);pointer-events:none;font-family:"Hind Siliguri","Noto Sans Bengali",sans-serif}
.lt3{position:relative;animation-duration:.85s;animation-timing-function:cubic-bezier(.16,.84,.3,1);animation-fill-mode:both}
.lt3.a-slide{animation-name:lt3enSlide}
.lt3.a-fade{animation-name:lt3enFade}
.lt3.a-zoom{animation-name:lt3enZoom}
.lt3.out{animation-duration:.6s;animation-timing-function:ease-in}
.lt3.out.a-slide{animation-name:lt3exSlide}
.lt3.out.a-fade{animation-name:lt3exFade}
.lt3.out.a-zoom{animation-name:lt3exZoom}
.lt3 .glow{position:absolute;left:-8%;top:-45%;width:135%;height:190%;background:radial-gradient(ellipse at 50% 50%,var(--a),transparent 70%);opacity:.5;filter:blur(38px);z-index:-1}
.lt3 .glass{position:relative;display:flex;align-items:stretch;background:linear-gradient(90deg,rgba(10,14,30,.82),rgba(10,14,30,.5));-webkit-backdrop-filter:blur(var(--bl)) saturate(1.4);backdrop-filter:blur(var(--bl)) saturate(1.4);border-radius:0 30px 30px 0;box-shadow:0 12px 44px rgba(0,0,0,.45);overflow:hidden}
.lt3 .glass.solid{background:linear-gradient(90deg,var(--a),var(--b));-webkit-backdrop-filter:none;backdrop-filter:none}
.lt3.r .glass{flex-direction:row-reverse;border-radius:30px 0 0 30px}
.lt3 .bar{width:calc(14px*var(--k));min-width:6px;flex:none;background:linear-gradient(var(--a),var(--b))}
.lt3 .solid .bar{background:rgba(255,255,255,.85)}
.lt3 .txt{padding:calc(clamp(16px,2.4vw,34px)*var(--k)) calc(clamp(28px,4vw,64px)*var(--k)) calc(clamp(16px,2.4vw,34px)*var(--k)) calc(clamp(20px,3vw,44px)*var(--k))}
.lt3.r .txt{text-align:right}
.lt3.c{text-align:center}
.lt3.c .glass{flex-direction:column;border-radius:30px}
.lt3.c .bar{width:100%;height:calc(10px*var(--k));min-height:5px}
.lt3.c .txt{padding:calc(clamp(18px,3vw,44px)*var(--k)) calc(clamp(30px,5vw,80px)*var(--k))}
.lt3.c.a-slide{animation-name:lt3enRise}
.lt3.c.out.a-slide{animation-name:lt3exRise}
.lt3 .nm{font-size:calc(clamp(26px,5vw,72px)*var(--k));font-weight:700;color:#fff;line-height:1.15;animation:lt3up .6s ease-out .35s both}
.lt3 .sb{font-size:calc(clamp(16px,2.6vw,38px)*var(--k));color:var(--a);margin-top:6px;animation:lt3up .6s ease-out .5s both}
.lt3 .det{font-size:calc(clamp(14px,2.1vw,30px)*var(--k));color:rgba(255,255,255,.92);white-space:pre-line;line-height:1.35;max-height:0;opacity:0;overflow:hidden;transition:max-height .7s ease,opacity .6s ease,margin .5s ease}
.lt3 .det.on{max-height:60vh;opacity:1;margin-top:10px}
.lt3 .solid .nm{color:#111}
.lt3 .solid .sb{color:#222}
.lt3 .solid .det{color:#111}
@keyframes lt3up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes lt3enSlide{from{transform:translateX(calc(var(--d)*105%));opacity:0}to{transform:none;opacity:1}}
@keyframes lt3exSlide{to{transform:translateX(calc(var(--d)*105%));opacity:0}}
@keyframes lt3enRise{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
@keyframes lt3exRise{to{transform:translateY(40px);opacity:0}}
@keyframes lt3enFade{from{opacity:0}to{opacity:1}}
@keyframes lt3exFade{to{opacity:0}}
@keyframes lt3enZoom{from{opacity:0;transform:scale(.8)}to{opacity:1;transform:none}}
@keyframes lt3exZoom{to{opacity:0;transform:scale(.8)}}
`;

export default function LowerThird({ l }: { l?: L }) {
  const [cur, setCur] = useState<L | null>(null);
  const [leaving, setLeaving] = useState(false);
  const sig = l ? JSON.stringify(l) : '';

  useEffect(() => {
    if (l && l.on && l.name) {
      setCur(l);
      setLeaving(false);
      return;
    }
    setLeaving(true);
    const t = setTimeout(() => setCur(null), 700);
    return () => clearTimeout(t);
  }, [sig]);

  const gfHref = cur && (cur as any).font === 'google' ? parseFont(String((cur as any).fontUrl || ''))?.href || '' : '';
  useEffect(() => {
    if (!gfHref) return;
    const have = Array.from(document.querySelectorAll('link[data-gf]')).some((x) => x.getAttribute('data-gf') === gfHref);
    if (have) return;
    const el = document.createElement('link');
    el.rel = 'stylesheet';
    el.href = gfHref;
    el.setAttribute('data-gf', gfHref);
    document.head.appendChild(el);
  }, [gfHref]);
  if (!cur) return null;
  if ((cur as any).look === 'act') return null; // action buttons show nothing
  if ((cur as any).look === 'slide') {
    return (
      <div key={cur.n} style={{ position: 'absolute', inset: 0, zIndex: 2, background: '#000', opacity: leaving ? 0 : 1, transition: 'opacity .6s' }}>
        <img src={(cur as any).img} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
      </div>
    );
  }
  if ((cur as any).code) return <CodeTag key={cur.n} c={cur as any} leaving={leaving} />;
  const more = pickTag(cur, leaving);
  if (more) return more;

  const c = cur;
  const size = c.size && K[c.size] ? c.size : 'l';
  const [a, b] = T[c.theme || ''] || T.gold;
  const right = c.side === 'right';
  const center = c.side === 'center';
  const pos = c.pos === 'top' || c.pos === 'middle' ? c.pos : 'bottom';
  const anim = c.anim === 'fade' || c.anim === 'zoom' ? c.anim : 'slide';
  const solid = c.style === 'solid';
  const blur = typeof c.blur === 'number' ? c.blur : 22;
  const showDet = !!c.details && c.showDetails !== false;

  const w: any = {
    '--k': K[size],
    '--mw': W[size],
    '--a': a,
    '--b': b,
    '--d': right ? 1 : -1,
    '--bl': `${blur}px`,
    [right ? 'right' : 'left']: center ? '50%' : 0,
  };
  if (pos === 'bottom') w.bottom = '9%';
  if (pos === 'top') w.top = '9%';
  if (pos === 'middle') {
    w.top = '50%';
    w.transform = 'translateY(-50%)';
  }
  if (center) {
    w.width = 'max-content';
    w.transform = pos === 'middle' ? 'translate(-50%,-50%)' : 'translateX(-50%)';
  }

  return (
    <div className="lt3w" style={w}>
      <style>{CSS}</style>
      <div key={c.n} className={`lt3 a-${anim}${leaving ? ' out' : ''}${right ? ' r' : ''}${center ? ' c' : ''}`}>
        {c.glow !== false && <div className="glow" />}
        <div className={`glass${solid ? ' solid' : ''}`}>
          <div className="bar" />
          <div className="txt">
            <div className="nm">{c.name}</div>
            {c.sub && <div className="sb">{c.sub}</div>}
            <div className={`det${showDet ? ' on' : ''}`}>{c.details}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
