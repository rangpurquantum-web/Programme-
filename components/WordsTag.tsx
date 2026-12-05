'use client';

const SC: Record<string, number> = { s: 0.7, m: 0.85, l: 1, xl: 1.2 };

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@500;600;700;800&display=swap');
.wd-s{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden;font-family:"Anek Bangla","Hind Siliguri","Noto Sans Bengali",sans-serif}
.wd-box{width:90%;text-align:center}
.wd-h{font-size:calc(9vmin*var(--sc));font-weight:800;color:var(--c1);margin-bottom:calc(4vmin*var(--sc));opacity:0;animation:wdHead 1s ease forwards;text-shadow:0 2px 12px rgba(197,139,24,.2)}
.wd-w{font-size:calc(11vmin*var(--sc));font-weight:800;line-height:1.5;color:var(--c2);opacity:0;transform:translateY(60px) scale(.8);animation:wdWord .8s cubic-bezier(.2,1,.3,1) forwards}
@keyframes wdHead{from{opacity:0;transform:translateY(-40px)}to{opacity:1;transform:translateY(0)}}
@keyframes wdWord{0%{opacity:0;transform:translateY(60px) scale(.8);filter:blur(10px)}70%{opacity:1;transform:translateY(-5px) scale(1.05);filter:blur(0)}100%{opacity:1;transform:translateY(0) scale(1);filter:blur(0)}}
`;

export default function WordsTag({
  heading,
  details,
  c1,
  c2,
  size,
  fam,
}: {
  heading: string;
  details: string;
  c1?: string;
  c2?: string;
  size?: string;
  fam?: string;
}) {
  const lines = (details || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => (s.startsWith('*') ? { t: s.slice(1).trim(), big: true } : { t: s, big: false }));

  const st: any = {
    '--sc': SC[size || 'l'] || 1,
    '--c1': c1 || '#C58B18',
    '--c2': c2 || '#222222',
  };
  if (fam) st.fontFamily = fam;

  return (
    <div className="wd-s" style={st}>
      <style>{CSS}</style>
      <div className="wd-box">
        {heading && <div className="wd-h">{heading}</div>}
        {lines.map((l, i) => (
          <div className="wd-w" key={i} style={{ animationDelay: `${0.7 + i * 0.6}s` }}>
            {l.big ? <span style={{ fontSize: '2.4em' }}>{l.t}</span> : l.t}
          </div>
        ))}
      </div>
    </div>
  );
}
