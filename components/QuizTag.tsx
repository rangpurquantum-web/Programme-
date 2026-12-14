'use client';

const SC: Record<string, number> = { s: 0.7, m: 0.85, l: 1, xl: 1.2 };
const LET = ['ক', 'খ', 'গ', 'ঘ'];

// Question on screen. Tap the tag again in the controller to reveal the answer.
export default function QuizTag({ c, fam }: { c: any; fam?: string }) {
  const type: string = c.qtype || 'choice';
  const opts: string[] = type === 'tf' ? ['সত্য', 'মিথ্যা'] : c.opts || [];
  const reveal = !!c.reveal;
  const ans = type === 'text' ? String(c.ans ?? '') : Number(c.ans);
  const st: any = { '--sc': SC[c.size] || 1, '--c1': c.c1 || '#C58B18', '--c2': c.c2 || '#222222' };
  if (fam) st.fontFamily = fam;
  return (
    <div className="qz-s" style={st}>
      <style>{`
.qz-s{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;font-family:"Anek Bangla","Hind Siliguri","Noto Sans Bengali",sans-serif}
.qz-box{width:min(88%,1100px);padding:4vmin 5vmin;border-radius:3vmin;background:rgba(255,255,255,.95);box-shadow:0 2vmin 8vmin rgba(0,0,0,.4);animation:qzBox .7s cubic-bezier(.16,.84,.3,1) both}
.qz-q{font-size:calc(7vmin*var(--sc));font-weight:800;line-height:1.35;color:var(--c2);text-align:center}
.qz-o{display:flex;align-items:center;gap:2vmin;margin-top:1.8vmin;padding:1.6vmin 2.4vmin;border-radius:2vmin;background:#eef1f8;color:#1b2340;font-size:calc(5.4vmin*var(--sc));font-weight:700;opacity:0;animation:qzIn .5s ease both}
.qz-l{flex:none;min-width:1.7em;height:1.7em;border-radius:50%;background:var(--c1);color:#fff;display:flex;align-items:center;justify-content:center;font-size:.8em}
.qz-o.ok{background:#16a34a;color:#fff;opacity:1;animation:qzPop .6s ease both}
.qz-o.ok .qz-l{background:#fff;color:#16a34a}
.qz-o.no{animation:none;opacity:.3}
.qz-c{margin-left:auto;font-size:1.1em}
.qz-a{margin-top:2.5vmin;padding:2vmin 3vmin;border-radius:2vmin;background:#16a34a;color:#fff;font-size:calc(6.4vmin*var(--sc));font-weight:800;text-align:center;animation:qzPop .6s ease both}
@keyframes qzBox{from{opacity:0;transform:translateY(5vmin) scale(.97)}to{opacity:1;transform:none}}
@keyframes qzIn{from{opacity:0;transform:translateY(2vmin)}to{opacity:1;transform:none}}
@keyframes qzPop{0%{transform:scale(.94)}60%{transform:scale(1.04)}100%{transform:scale(1)}}
`}</style>
      <div className="qz-box">
        <div className="qz-q">{c.name}</div>
        {type !== 'text' &&
          opts.map((o, i) => (
            <div key={i} className={`qz-o${reveal ? (i === ans ? ' ok' : ' no') : ''}`} style={{ animationDelay: reveal ? undefined : `${0.5 + i * 0.18}s` }}>
              <span className="qz-l">{type === 'tf' ? (i === 0 ? '✔' : '✘') : LET[i]}</span>
              <span>{o}</span>
              {reveal && i === ans ? <span className="qz-c">✓</span> : null}
            </div>
          ))}
        {type === 'text' && reveal ? <div className="qz-a">উত্তর: {ans}</div> : null}
      </div>
    </div>
  );
}
