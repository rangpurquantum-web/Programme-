'use client';
import { useEffect, useState } from 'react';

const SC: Record<string, number> = { s: 0.7, m: 0.85, l: 1, xl: 1.2 };

const fmt = (t: number) => {
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const mm = String(m).padStart(2, '0'), ss = String(s).padStart(2, '0');
  return bn(h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`);
};

const BN = '০১২৩৪৫৬৭৮৯';
const bn = (s: string) => s.replace(/[0-9]/g, (d) => BN[Number(d)]);

// Counts down from c.tsec seconds, starting the moment the tag appears.
export default function TimerTag({ c, fam }: { c: any; fam?: string }) {
  const total = Math.max(1, Number(c.tsec) || 60);
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, total - Math.floor((now - start) / 1000));
  const done = left === 0;
  const st: any = { '--sc': SC[c.size] || 1, '--c1': c.c1 || '#C58B18', '--c2': c.c2 || '#ffffff' };
  if (fam) st.fontFamily = fam;
  return (
    <div className="tm-s" style={st}>
      <style>{`
.tm-s{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:"Anek Bangla","Hind Siliguri","Noto Sans Bengali",sans-serif}
.tm-box{text-align:center;max-width:92%;text-shadow:0 .3vmin 1.2vmin rgba(0,0,0,.35),0 0 2.5vmin rgba(255,255,255,.7)}
.tm-h{font-size:calc(8vmin*var(--sc));font-weight:800;color:var(--c2);line-height:1.3;margin-bottom:1vmin}
.tm-d{font-size:calc(24vmin*var(--sc));font-weight:800;color:var(--c1);line-height:1.1;font-variant-numeric:tabular-nums;letter-spacing:.02em}
.tm-d.end{color:#ff4d4d;animation:tmBlink 1s steps(2,start) infinite}
@keyframes tmBlink{50%{opacity:.25}}
`}</style>
      <div className="tm-box">
        {c.name ? <div className="tm-h">{c.name}</div> : null}
        <div className={`tm-d${done ? ' end' : ''}`}>
          {fmt(left).split('').map((ch, i) => (
            <span key={i} style={{ display: 'inline-block', width: ch === ':' ? '0.35em' : '0.72em', textAlign: 'center' }}>{ch}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
