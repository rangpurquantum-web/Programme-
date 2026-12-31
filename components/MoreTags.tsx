'use client';
import { parseFont } from '@/lib/gfont';
import EventTag from './EventTag';
import WordsTag from './WordsTag';
import TimerTag from './TimerTag';
import QuizTag from './QuizTag';

const SC: Record<string, number> = { s: 0.7, m: 0.85, l: 1, xl: 1.2 };

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@500;600;700;800&family=Hind+Siliguri:wght@500;600;700;800&display=swap');
.tp-s,.rg-s{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden}
.tp-s{font-family:"Anek Bangla","Hind Siliguri","Noto Sans Bengali",sans-serif}
.rg-s{font-family:"Hind Siliguri","Anek Bangla","Noto Sans Bengali",sans-serif}
.tp-box{width:90%;text-align:center}
.tp-label{font-size:calc(6vmin*var(--sc));font-weight:700;color:var(--c1);opacity:0;animation:tpLabel .9s ease .2s forwards}
.tp-topic{font-size:calc(16vmin*var(--sc));font-weight:800;line-height:1.35;color:var(--c2);opacity:0;transform:scale(1.7);filter:blur(15px);animation:tpTopic 1.2s cubic-bezier(.2,1,.3,1) .7s forwards}
.tp-line{width:0;height:3px;background:var(--c1);margin:3vmin auto;animation:tpLine .8s ease 1.7s forwards}
.tp-sl{font-size:calc(4.5vmin*var(--sc));font-weight:700;color:var(--c2);opacity:0;animation:tpFade .8s ease 1.9s forwards}
.tp-post{font-size:calc(5vmin*var(--sc));font-weight:600;line-height:1.5;white-space:pre-line;color:var(--c2);opacity:0;animation:tpFade .8s ease 2.7s forwards}
.tp-sp{font-size:calc(9vmin*var(--sc));font-weight:800;color:var(--c2);margin-top:1vmin;opacity:0;transform:translateY(40px);animation:tpSp .9s cubic-bezier(.2,1,.3,1) 2.2s forwards}
@keyframes tpLabel{from{opacity:0;transform:translateY(-30px)}to{opacity:1;transform:translateY(0)}}
@keyframes tpTopic{0%{opacity:0;transform:scale(1.7);filter:blur(15px)}70%{opacity:1;transform:scale(.95);filter:blur(0)}100%{opacity:1;transform:scale(1);filter:blur(0)}}
@keyframes tpLine{to{width:65%}}
@keyframes tpFade{to{opacity:1}}
@keyframes tpSp{to{opacity:1;transform:translateY(0)}}
.rg-scene{position:relative;text-align:center}
.rg-ring{position:absolute;width:calc(20vmin*var(--sc));height:calc(20vmin*var(--sc));border:0.5px solid var(--c2);border-radius:50%;left:50%;top:50%;transform:translate(-50%,-50%) scale(.3);opacity:0;animation:rgExpand 5s ease-out infinite}
.rg-t{position:relative;z-index:2;font-size:calc(22vmin*var(--sc));font-weight:800;color:var(--c2);line-height:1.15;opacity:0;transform:translateY(35px);animation:rgIn 1.5s ease .5s forwards}
.rg-sub{font-size:calc(11vmin*var(--sc));font-weight:600;color:var(--c1);margin-top:1vmin;opacity:0;transform:translateY(20px);animation:rgIn 1.5s ease 1.2s forwards}
@keyframes rgExpand{0%{transform:translate(-50%,-50%) scale(.3);opacity:0}25%{opacity:.7}100%{transform:translate(-50%,-50%) scale(5);opacity:0}}
@keyframes rgIn{to{opacity:1;transform:translateY(0)}}
`;

function famOf(c: any): string | undefined {
  if (String(c.font || '').startsWith('up:')) return `"${String(c.font).slice(3)}", sans-serif`;
  if (c.font === 'sutonny') return 'SutonnyOMJ, "Anek Bangla", sans-serif';
  if (c.font === 'google') {
    const p = parseFont(String(c.fontUrl || ''));
    return p ? `"${p.family}", sans-serif` : undefined;
  }
  return undefined;
}

function TopicTag({ c }: { c: any }) {
  const d = String(c.details || '').split('\n').map((s) => s.trim()).filter(Boolean);
  const st: any = { '--sc': SC[c.size] || 1, '--c1': c.c1 || '#C58B18', '--c2': c.c2 || '#222222' };
  const fam = famOf(c);
  if (fam) st.fontFamily = fam;
  return (
    <div className="tp-s" style={st}>
      <style>{CSS}</style>
      <div className="tp-box">
        <div className="tp-label">{d[0] || 'আলোচনার বিষয়'}</div>
        <div className="tp-topic">{c.name}</div>
        {c.sub ? (
          <>
            <div className="tp-line" />
            <div className="tp-sl">{d[1] || 'আলোচক'}</div>
            <div className="tp-sp">{c.sub}</div>
            {c.post ? <div className="tp-post">{c.post}</div> : null}
          </>
        ) : null}
      </div>
    </div>
  );
}

function RingsTag({ c }: { c: any }) {
  const st: any = { '--sc': SC[c.size] || 1, '--c1': c.c1 || '#168B83', '--c2': c.c2 || '#222222' };
  const fam = famOf(c);
  if (fam) st.fontFamily = fam;
  return (
    <div className="rg-s" style={st}>
      <style>{CSS}</style>
      <div className="rg-scene">
        <div className="rg-ring" />
        <div className="rg-ring" style={{ animationDelay: '1.2s' }} />
        <div className="rg-ring" style={{ animationDelay: '2.4s' }} />
        <div className="rg-t">{c.name}</div>
        {c.sub ? <div className="rg-sub">{c.sub}</div> : null}
      </div>
    </div>
  );
}

export function pickTag(c: any, leaving: boolean) {
  const look = c.look;
  if (look !== 'event' && look !== 'words' && look !== 'topic' && look !== 'rings' && look !== 'timer' && look !== 'quiz' && look !== 'quizset') return null;
  const fam = famOf(c);
  let el: any = null;

  if (look === 'event') {
    const det = String(c.details || '').split('\n').map((s) => s.trim()).filter(Boolean);
    const lines = [c.sub, ...det.filter((s) => !s.includes('|'))].filter(Boolean);
    const secs = det
      .filter((s) => s.includes('|'))
      .map((s) => {
        const [l = '', d = '', sm = ''] = s.split('|').map((x) => x.trim());
        return { l, d, s: sm };
      });
    el = <EventTag title={c.name} lines={lines} secs={secs} c2={c.c2} size={c.size} fam={fam} />;
  } else if (look === 'words') {
    el = <WordsTag heading={c.name} details={c.details || ''} c1={c.c1} c2={c.c2} size={c.size} fam={fam} />;
  } else if (look === 'quizset') {
    // same question design; cards sit in rows under the heading with no empty bands
    const list: any[] = c.items || [];
    const z = Number(c.zoom) || 1;
    const f = (list.length > 4 ? 2.9 : 3.8) * z;
    const width = list.length < 2 ? '80%' : list.length <= 4 ? '47%' : '31%';
    el = (
      <div className="pf-qs" style={{ position: 'absolute', left: 0, right: 0, top: '27%', bottom: '1%', zIndex: 20, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'flex-start', alignItems: 'stretch', gap: '2vmin 2vw' }}>
        <style>{`.pf-qs .qz-s{position:static;display:flex;height:100%}.pf-qs .qz-box{width:100%;padding:${f * 0.6}vmin ${f * 0.7}vmin}.pf-qs .qz-q{font-size:${f}vmin!important}.pf-qs .qz-o{font-size:${f * 0.78}vmin!important;margin-top:${f * 0.22}vmin;padding:${f * 0.2}vmin ${f * 0.35}vmin}.pf-qs .qz-a{font-size:${f * 0.9}vmin!important;margin-top:${f * 0.3}vmin;padding:${f * 0.25}vmin}`}</style>
        {list.map((q, i) => (
          <div key={i} style={{ width }}>
            <QuizTag c={{ ...q, reveal: c.reveal }} fam={famOf(q)} />
          </div>
        ))}
      </div>
    );
  } else if (look === 'quiz') {
    el = <QuizTag c={c} fam={fam} />;
  } else if (look === 'timer') {
    el = <TimerTag c={c} fam={fam} />;
  } else if (look === 'topic') {
    el = <TopicTag c={c} />;
  } else {
    el = <RingsTag c={c} />;
  }

  return (
    <div
      key={c.n}
      style={{ position: 'absolute', inset: 0, zIndex: 20, pointerEvents: 'none', opacity: leaving ? 0 : 1, transition: 'opacity .6s ease' }}
    >
      {el}
    </div>
  );
}