'use client';

type Sec = { l: string; d: string; s: string };

const SC: Record<string, number> = { s: 0.7, m: 0.85, l: 1, xl: 1.2 };

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@500;600;700;800&display=swap');
.ev-s{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden;font-family:"Anek Bangla","Hind Siliguri","Noto Sans Bengali",sans-serif}
.ev-box{width:92%;text-align:center;position:relative;color:var(--c2)}
.ev-title{font-size:calc(10vmin*var(--sc));font-weight:800;line-height:1.3;opacity:0;animation:evTitle 1.2s cubic-bezier(.2,1,.3,1) .2s forwards;text-shadow:0 3px 15px rgba(0,0,0,.12)}
.ev-line{width:0;height:calc(.3vmin*var(--sc) + 1px);margin:calc(1.5vmin*var(--sc)) auto calc(2vmin*var(--sc));background:var(--c2);animation:evLine .8s ease 1s forwards}
.ev-info{font-size:calc(4.1vmin*var(--sc));font-weight:600;line-height:1.4;opacity:0;transform:translateX(-70px);animation:evInfo .8s cubic-bezier(.2,1,.3,1) forwards}
.ev-sec{margin-top:calc(1.5vmin*var(--sc));opacity:0;transform:translateY(30px);animation:evSec .8s ease forwards}
.ev-label{font-size:calc(3.2vmin*var(--sc));font-weight:800}
.ev-detail{font-size:calc(3.8vmin*var(--sc));font-weight:600;line-height:1.35;opacity:.92}
.ev-small{font-size:calc(3.1vmin*var(--sc));opacity:.8}
@keyframes evTitle{0%{opacity:0;transform:scale(1.8);filter:blur(15px)}70%{opacity:1;transform:scale(.96);filter:blur(0)}100%{opacity:1;transform:scale(1);filter:blur(0)}}
@keyframes evLine{to{width:70%}}
@keyframes evInfo{to{opacity:1;transform:translateX(0)}}
@keyframes evSec{to{opacity:1;transform:translateY(0)}}
`;

export default function EventTag({
  title,
  lines,
  secs,
  c2,
  size,
  fam,
}: {
  title: string;
  lines: string[];
  secs: Sec[];
  c2?: string;
  size?: string;
  fam?: string;
}) {
  const st: any = { '--sc': SC[size || 'l'] || 1, '--c2': c2 || '#222222' };
  if (fam) st.fontFamily = fam;
  const base = 1.1 + lines.length * 0.25;
  const list = secs.filter((x) => x.l || x.d || x.s);

  return (
    <div className="ev-s" style={st}>
      <style>{CSS}</style>
      <div className="ev-box">
        <div className="ev-title">{title}</div>
        <div className="ev-line" />
        {lines.map((t, i) => (
          <div key={i} className="ev-info" style={{ animationDelay: `${(1.1 + i * 0.25).toFixed(2)}s` }}>{t}</div>
        ))}
        {list.map((x, i) => (
          <div key={i} className="ev-sec" style={{ animationDelay: `${(base + i * 0.38).toFixed(2)}s` }}>
            {x.l ? <div className="ev-label">{x.l}</div> : null}
            {x.d ? <div className="ev-detail">{x.d}</div> : null}
            {x.s ? <div className="ev-small">{x.s}</div> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
