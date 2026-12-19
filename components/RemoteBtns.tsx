'use client';
import { Children, useRef, useState, type ReactNode } from 'react';
import type { RBtn, RStep } from '@/lib/useRemoteBtns';

function probe(url: string, kind: 'audio' | 'video'): Promise<number> {
  return new Promise((resolve) => {
    const el: HTMLMediaElement = kind === 'video' ? document.createElement('video') : new Audio();
    const tm = setTimeout(() => resolve(0), 12000);
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      clearTimeout(tm);
      resolve(isFinite(el.duration) ? el.duration : 0);
    };
    el.onerror = () => {
      clearTimeout(tm);
      resolve(0);
    };
    el.src = url;
  });
}

const PER = 10;

const PAGE_CSS = `
.rm .rbwrap{display:flex;flex-direction:column;flex:1;min-height:0;min-width:0;grid-column:1/-1}
.rm .rbpg{display:flex;flex:1;min-height:0;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;overscroll-behavior-x:contain}
.rm .rbpg::-webkit-scrollbar{display:none}
.rm .rbpage{flex:0 0 100%;min-width:0;height:100%;scroll-snap-align:start;scroll-snap-stop:always;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:minmax(38px,64px);gap:8px;align-content:start;box-sizing:border-box;padding:6px 6px 0}
.rm .rbpage .k{min-height:0}
.rm .rbdots{flex:none;display:flex;justify-content:center;gap:7px;margin-top:10px}
.rm .rbdots i{width:7px;height:7px;border-radius:50%;background:#c9d6f7}
.rm .rbdots i.on{background:#4a46e0}
`;

// Shows 10 buttons at a time; swipe left to see the next 10.
function Pager({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);
  const pages: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += PER) pages.push(items.slice(i, i + PER));
  const [pg, setPg] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className="rbwrap">
      <style>{PAGE_CSS}</style>
      <div className="rbpg" ref={ref} onScroll={(e) => setPg(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {pages.map((c, i) => (
          <div className="rbpage" key={i}>{c}</div>
        ))}
      </div>
      {pages.length > 1 && (
        <div className="rbdots">
          {pages.map((_, i) => (
            <i key={i} className={i === pg ? 'on' : ''} />
          ))}
        </div>
      )}
    </div>
  );
}

const CSS = `
.rm .rbcell{position:relative;display:flex}
.rm .rbcell .k{flex:1;padding:8px 30px}
.rm .rbcell .rb{all:unset;box-sizing:border-box;position:absolute;width:26px;height:26px;border-radius:50%;background:rgba(255,255,255,.92);color:#4a46e0;font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.2)}
.rm .rbcell .rb[disabled]{opacity:.3}
.rm .rbcell .rb.l{left:3px;top:50%;margin-top:-13px}
.rm .rbcell .rb.r{right:3px;top:50%;margin-top:-13px}
.rm .rbcell .rb.x{right:-6px;top:-6px;width:22px;height:22px;font-size:12px;background:#e0344a;color:#fff}
.rm .k.add{background:#fff;border:2px dashed #6f9bf5;color:#4a46e0}
.rm .k.ghost{background:#e8eefc;color:#4a46e0}
.rm .rbov{position:fixed;inset:0;background:rgba(20,24,50,.45);z-index:50;display:flex;align-items:flex-end;justify-content:center}
.rm .rbm{background:#fff;width:100%;max-width:440px;max-height:92vh;overflow:auto;border-radius:22px 22px 0 0;padding:16px 16px 26px;box-sizing:border-box}
.rm .rbm h2{margin:0 0 6px;font-size:17px}
.rm .rbm input[type=text],.rm .rbm input[type=number],.rm .rbm input[type=time],.rm .rbm select{width:100%;box-sizing:border-box;padding:9px 10px;font-size:15px;border:1px solid #c9d6f7;border-radius:10px;background:#f6f8ff;color:#1c2140;margin-top:4px;font-family:inherit}
.rm .rbm label{display:block;font-size:13px;color:#4a5280;margin-top:10px}
.rm .rbm .hint{font-size:12px;color:#8b95b8;margin-top:4px}
.rm .rbst{border:1px solid #dfe6fb;border-radius:14px;padding:10px;margin-top:12px;background:#fbfcff}
.rm .rbst .hd{display:flex;align-items:center;justify-content:space-between;font-weight:600;font-size:14px;color:#4a46e0}
.rm .rbst .hd span{display:flex;gap:4px}
.rm .rbmini{all:unset;box-sizing:border-box;padding:4px 10px;border-radius:8px;background:#e8eefc;color:#4a46e0;font-size:13px;cursor:pointer}
.rm .rbmini[disabled]{opacity:.35}
.rm .rbch{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.rm .rbch button{all:unset;box-sizing:border-box;padding:5px 12px;border-radius:99px;border:1px solid #c9d6f7;color:#4a5280;font-size:13px;cursor:pointer}
.rm .rbch button.on{background:#4a46e0;border-color:#4a46e0;color:#fff;font-weight:600}
.rm .rbrow{display:flex;gap:8px}
.rm .rbrow>div{flex:1}
.rm .rbchk{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:14px;color:#2a3158}
.rm .rbchk input{width:18px;height:18px}
.rm .rbact{display:flex;gap:8px;margin-top:16px}
.rm .rbact .k{flex:1}
.rm .rberr{color:#e0344a;font-size:13px;margin-top:8px}
.rm .rbpin{grid-column:1/-1;flex:none;display:grid;gap:8px;padding:6px 6px 8px;margin-bottom:6px;border-bottom:2px solid #e3eafb}
.rm .rbpin .k{min-height:46px}
.rm .rbpin .rbcell .k{padding:8px 24px}
.rm .rbcell .rb.p{left:-6px;top:-6px;width:22px;height:22px;font-size:11px;background:#dfe6fb;color:#4a46e0}
.rm .rbcell .rb.p.on{background:#4a46e0;color:#fff}
`;

const uid = () => Math.random().toString(36).slice(2, 9);
const newStep = (): RStep => ({ tags: [], ticker: false, mode: 'hold', secs: 8, each: 8 });
const same = (a: any, b: any) => a.name === b.name && (a.sub || '') === (b.sub || '');

export default function RemoteBtns({
  btns,
  edit,
  tags,
  audios,
  videos,
  run,
  onStart,
  onStop,
  onSave,
  onAct,
}: {
  btns: RBtn[];
  edit: boolean;
  tags: any[];
  audios: { name: string; url: string }[];
  videos: { name: string; url: string }[];
  run: { id: string; at: number } | null;
  onStart: (b: RBtn) => void;
  onStop: () => void;
  onSave: (next: RBtn[]) => void;
  onAct: (k: 'prev' | 'next') => void;
}) {
  const [d, setD] = useState<RBtn | null>(null);
  const [at, setAt] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [pinMsg, setPinMsg] = useState('');

  const move = (i: number, dir: number) => {
    const j = i + dir;
    if (j < 0 || j >= btns.length) return;
    const n = [...btns];
    [n[i], n[j]] = [n[j], n[i]];
    onSave(n);
  };
  const del = (i: number) => {
    if (!window.confirm(`"${btns[i].name}" মুছবেন?`)) return;
    onSave(btns.filter((_, k) => k !== i));
  };
  const openEdit = (i: number) => {
    setAt(i);
    setErr('');
    setD(JSON.parse(JSON.stringify(btns[i])));
  };
  const openNew = () => {
    setAt(-1);
    setErr('');
    setD({ id: uid(), name: '', steps: [newStep()] });
  };
  const setStep = (si: number, p: Partial<RStep>) => setD((o) => (o ? { ...o, steps: o.steps.map((s, k) => (k === si ? { ...s, ...p } : s)) } : o));
  const moveStep = (si: number, dir: number) =>
    setD((o) => {
      if (!o) return o;
      const j = si + dir;
      if (j < 0 || j >= o.steps.length) return o;
      const n = [...o.steps];
      [n[si], n[j]] = [n[j], n[si]];
      return { ...o, steps: n };
    });
  const delStep = (si: number) => setD((o) => (o && o.steps.length > 1 ? { ...o, steps: o.steps.filter((_, k) => k !== si) } : o));
  const toggleTag = (si: number, x: any) => {
    if (!d) return;
    const cur = d.steps[si].tags;
    const has = cur.some((r) => same(r, x));
    setStep(si, { tags: has ? cur.filter((r) => !same(r, x)) : [...cur, { name: x.name, sub: x.sub || '' }] });
  };
  async function pickMedia(si: number, val: string) {
    if (!val) return setStep(si, { media: undefined });
    const kind = val[0] === 'v' ? 'video' : 'audio';
    const it = (kind === 'video' ? videos : audios)[Number(val.slice(1))];
    if (!it) return;
    setBusy(true);
    const dur = Math.ceil(await probe(it.url, kind));
    setBusy(false);
    setStep(si, { media: { kind, name: it.name, url: it.url, dur } });
  }
  const mediaVal = (s: RStep) => {
    if (!s.media) return '';
    const l = s.media.kind === 'video' ? videos : audios;
    const i = l.findIndex((x) => x.url === s.media!.url);
    return i < 0 ? '' : (s.media.kind === 'video' ? 'v' : 'a') + i;
  };
  function save() {
    if (!d) return;
    if (d.auto && !d.at) return setErr('সময় দিন।');
    const bad = d.steps.findIndex((s) => !s.tags.length && !s.media && !s.ticker);
    if (bad >= 0) return setErr(`ধাপ ${bad + 1}-এ কিছুই বাছা হয়নি।`);
    const bt = d.steps.findIndex((s) => s.ticker && !(s.tickerText || '').trim());
    if (bt >= 0) return setErr(`ধাপ ${bt + 1}: স্ক্রলিং টেক্সট লিখুন।`);
    const name = d.name.trim() || d.steps[0].tags[0]?.name || d.steps[0].media?.name || 'বাটন';
    const b = { ...d, name };
    onSave(at >= 0 ? btns.map((x, k) => (k === at ? b : x)) : [...btns, b]);
    setD(null);
  }

  // স্থায়ী বাটন: ওপরের আলাদা সারিতে থাকে, পাতা সরালেও সরে না (সর্বোচ্চ ৩টি)
  const pinned = btns.filter((x) => x.pin);
  const nb = (i: number, dir: number) => {
    let j = i + dir;
    while (j >= 0 && j < btns.length && !!btns[j].pin !== !!btns[i].pin) j += dir;
    return j >= 0 && j < btns.length ? j : -1;
  };
  const moveSame = (i: number, dir: number) => {
    const j = nb(i, dir);
    if (j < 0) return;
    const n = [...btns];
    [n[i], n[j]] = [n[j], n[i]];
    onSave(n);
  };
  const togglePin = (i: number) => {
    if (!btns[i].pin && btns.filter((x) => x.pin).length >= 3) {
      setPinMsg('ওপরে সর্বোচ্চ ৩টি বাটন রাখা যায়।');
      return;
    }
    setPinMsg('');
    onSave(btns.map((x, k) => (k === i ? { ...x, pin: !x.pin } : x)));
  };
  const cell = (b: RBtn, i: number) =>
    edit ? (
      <div key={b.id} className="rbcell">
        <button className="k" onClick={() => (b.kind ? undefined : openEdit(i))}>
          <span>
            {b.name}
            {b.steps.length > 1 ? <small>{b.steps.length} ধাপ</small> : null}
          </span>
        </button>
        <button className="rb l" disabled={nb(i, -1) < 0} onClick={() => moveSame(i, -1)} aria-label="Left">‹</button>
        <button className="rb r" disabled={nb(i, 1) < 0} onClick={() => moveSame(i, 1)} aria-label="Right">›</button>
        <button className="rb x" onClick={() => del(i)} aria-label="Delete">✕</button>
        <button className={`rb p ${b.pin ? 'on' : ''}`} onClick={() => togglePin(i)} aria-label="Pin">📌</button>
      </div>
    ) : (
      <button key={b.id} className={`k ${run?.id === b.id ? 'on' : ''}`} onClick={() => (b.kind ? onAct(b.kind) : run?.id === b.id ? onStop() : onStart(b))}>
        <span>
          {b.name}
          {b.auto && b.at && run?.id !== b.id ? <small>⏰ {b.at}</small> : null}
          {run?.id === b.id ? <small>▶ ধাপ {run.at + 1}/{b.steps.length} · আবার চাপলে বন্ধ</small> : b.steps.length > 1 ? <small>{b.steps.length} ধাপ</small> : null}
        </span>
      </button>
    );

  return (
    <>
      <style>{CSS}</style>
      {pinned.length > 0 && (
        <div className="rbpin" style={{ gridTemplateColumns: `repeat(${pinned.length}, 1fr)` }}>
          {btns.map((b, i) => (b.pin ? cell(b, i) : null))}
        </div>
      )}
      {edit && (
        <div className="hint" style={{ fontSize: 12, color: pinMsg ? '#e0344a' : '#8b95b8', padding: '0 6px 4px' }}>
          {pinMsg || '📌 চেপে বাটন ওপরে স্থায়ী রাখুন (সর্বোচ্চ ৩টি)'}
        </div>
      )}
      <Pager>
      {btns.map((b, i) => (b.pin ? null : cell(b, i)))}
      {edit && <button className="k add" onClick={openNew}>＋ নতুন বাটন</button>}
      {edit && !btns.some((x) => x.kind === 'prev') && <button className="k add" onClick={() => onSave([...btns, { id: uid(), name: '◂ Previous', kind: 'prev', steps: [] }])}>＋ ◂ Previous (স্থায়ী)</button>}
      {edit && !btns.some((x) => x.kind === 'next') && <button className="k add" onClick={() => onSave([...btns, { id: uid(), name: 'Next ▸', kind: 'next', steps: [] }])}>＋ Next ▸ (স্থায়ী)</button>}
      {!edit && btns.length === 0 && <div className="empty">কোনো বাটন নেই। উপরে ডানের ✎ চেপে বাটন বানান।</div>}
      </Pager>

      {d && (
        <div className="rbov" onClick={(e) => e.target === e.currentTarget && setD(null)}>
          <div className="rbm">
            <h2>{at >= 0 ? 'বাটন এডিট' : 'নতুন বাটন'}</h2>
            <label>
              বাটনের নাম
              <input type="text" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="যেমন: মেডিটেশন" />
            </label>

            {d.steps.map((s, si) => (
              <div className="rbst" key={si}>
                <div className="hd">
                  ধাপ {si + 1}
                  <span>
                    <button className="rbmini" disabled={si === 0} onClick={() => moveStep(si, -1)}>↑</button>
                    <button className="rbmini" disabled={si === d.steps.length - 1} onClick={() => moveStep(si, 1)}>↓</button>
                    <button className="rbmini" disabled={d.steps.length < 2} onClick={() => delStep(si)}>✕</button>
                  </span>
                </div>

                <label>ট্যাগ (একাধিক বাছলে একটার পর একটা চলবে)</label>
                <div className="rbch">
                  {tags.map((x, i) => {
                    const ord = s.tags.findIndex((r) => same(r, x));
                    return (
                      <button key={i} className={ord >= 0 ? 'on' : ''} onClick={() => toggleTag(si, x)}>
                        {ord >= 0 ? `${ord + 1}. ` : ''}
                        {x.name}
                        {x.sub ? ` · ${x.sub}` : ''}
                      </button>
                    );
                  })}
                  {tags.length === 0 && <span className="hint">কন্ট্রোলারে কোনো ট্যাগ নেই।</span>}
                </div>

                <label>
                  অডিও / ভিডিও (সঙ্গে চালু হবে)
                  <select value={mediaVal(s)} onChange={(e) => pickMedia(si, e.target.value)}>
                    <option value="">— কিছু না —</option>
                    {audios.map((a, i) => <option key={'a' + i} value={'a' + i}>🎵 {a.name}</option>)}
                    {videos.map((v, i) => <option key={'v' + i} value={'v' + i}>🎬 {v.name}</option>)}
                  </select>
                </label>

                <div className="rbchk">
                  <input type="checkbox" id={`tk${si}`} checked={!!s.ticker} onChange={(e) => setStep(si, { ticker: e.target.checked })} />
                  <label htmlFor={`tk${si}`} style={{ margin: 0 }}>নিচ দিয়ে স্ক্রলিং টেক্সট চলবে</label>
                </div>
                {s.ticker && (
                  <label>
                    স্ক্রলিং টেক্সট
                    <input type="text" value={s.tickerText || ''} onChange={(e) => setStep(si, { tickerText: e.target.value })} placeholder="যা নিচ দিয়ে চলবে সেটা লিখুন" />
                  </label>
                )}

                <label>
                  এই ধাপ কখন শেষ হবে
                  <select value={s.mode} onChange={(e) => setStep(si, { mode: e.target.value as RStep['mode'] })}>
                    <option value="hold">চলতেই থাকবে (আমি বন্ধ না করা পর্যন্ত)</option>
                    <option value="secs">এত সেকেন্ড পর পরের ধাপে</option>
                    <option value="media">অডিও/ভিডিও শেষ হলে পরের ধাপে</option>
                    <option value="cycle">ট্যাগগুলো একবার দেখানো হলে পরের ধাপে</option>
                  </select>
                </label>
                <div className="rbrow">
                  {(s.tags.length > 1 || s.mode === 'cycle') && (
                    <div>
                      <label>
                        প্রতি ট্যাগ (সেকেন্ড)
                        <input type="number" min={2} value={s.each} onChange={(e) => setStep(si, { each: Number(e.target.value) })} />
                      </label>
                    </div>
                  )}
                  {s.mode === 'secs' && (
                    <div>
                      <label>
                        মোট (সেকেন্ড)
                        <input type="number" min={1} value={s.secs} onChange={(e) => setStep(si, { secs: Number(e.target.value) })} />
                      </label>
                    </div>
                  )}
                </div>
              </div>
            ))}

            <div className="rbact">
              <button className="k ghost" onClick={() => setD({ ...d, steps: [...d.steps, newStep()] })}>＋ ধাপ</button>
            </div>
            <div className="rbst">
              <div className="rbchk" style={{ marginTop: 0 }}>
                <input type="checkbox" id="rbauto" checked={!!d.auto} onChange={(e) => setD({ ...d, auto: e.target.checked, at: d.at || '08:00' })} />
                <label htmlFor="rbauto" style={{ margin: 0 }}>⏰ নির্দিষ্ট সময়ে নিজে চালু হবে</label>
              </div>
              {d.auto && (
                <label>
                  সময় (ঢাকা, প্রতিদিন)
                  <input type="time" value={d.at || '08:00'} onChange={(e) => setD({ ...d, at: e.target.value })} />
                </label>
              )}
              <div className="hint">সময়ে চালু হতে রিমোট পেজ ফোনে খোলা থাকতে হবে।</div>
            </div>
            <div className="hint">শেষ ধাপ "চলতেই থাকবে" না হলে, শেষ ধাপের পর সব বন্ধ হয়ে যাবে।</div>
            {err && <div className="rberr">{err}</div>}
            <div className="rbact">
              <button className="k ghost" onClick={() => setD(null)}>বাতিল</button>
              <button className="k on" disabled={busy} onClick={save}>{busy ? '…' : 'সেভ'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
