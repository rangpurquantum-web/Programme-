'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import TagEditModal from '@/components/TagEditModal';

const CSS = `
.ed{position:fixed;inset:0;display:grid;grid-template:40px 1fr/240px 1fr 260px;background:#1e1e1e;color:#e6e6e6;font:11px/1.4 Inter,"Hind Siliguri",system-ui,sans-serif}
.ed header{grid-column:1/-1;display:flex;align-items:center;gap:12px;padding:0 12px;background:#2c2c2c;border-bottom:1px solid #404040}
.ed header b{flex:1;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ed a{color:#aaa;text-decoration:none}
.ed aside{background:#2c2c2c;overflow:auto;min-height:0}
.ed aside.l{border-right:1px solid #404040}.ed aside.r{border-left:1px solid #404040}
.ed h4{margin:0;padding:10px 12px 4px;font-size:11px;font-weight:600;border-top:1px solid #404040}
.ed button{all:unset;box-sizing:border-box;cursor:pointer;border-radius:3px}
.ed button:focus-visible,.ed input:focus-visible{outline:1px solid #0d99ff}
.ed .row{display:flex;width:100%;gap:8px;padding:5px 12px;border-radius:0}
.ed .row:hover{background:#383838}.ed .row.sel{background:#094771}
.ed .row span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ed .row i{font-style:normal;color:#ff5a52;font-weight:700}
.ed main{display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;padding:28px;container-type:size;background:#1e1e1e}
.ed .frame{width:min(100cqw,177.77cqh)}
.ed .frame small{display:block;color:#999;margin-bottom:4px}
.ed .board{position:relative;aspect-ratio:16/9;overflow:hidden;background:#000;outline:1px solid #555}
.ed iframe{position:absolute;top:0;left:0;width:1280px;height:720px;border:0;transform-origin:0 0;pointer-events:none}
.ed .g{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:4px 12px 10px}
.ed label{display:flex;align-items:center;gap:6px;background:#383838;border-radius:3px;padding:0 6px;color:#999}
.ed input{width:100%;min-width:0;background:none;border:0;color:#fff;font:inherit;padding:5px 0}
.ed .wide{grid-column:1/-1}
.ed .btn{text-align:center;padding:5px 8px;background:#383838}
.ed .btn.on{background:#0d99ff;color:#fff}
.ed p{margin:8px 12px;color:#999}
@media(max-width:900px){.ed{grid-template:40px auto 1fr 1fr/1fr;overflow:auto}.ed main{aspect-ratio:16/9;padding:10px}}
`;

export default function Editor({ params }: { params: { id: string } }) {
  const [p, setP] = useState<any>(null);
  const [err, setErr] = useState('');
  const [sel, setSel] = useState(-1);
  const [edit, setEdit] = useState<number | null>(null);
  const [scale, setScale] = useState(0.5);
  const board = useRef<HTMLDivElement>(null);
  const url = `/api/programs/${params.id}`;

  const load = useCallback(async () => {
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (r.ok) setP(await r.json());
    } catch {}
  }, [url]);
  useEffect(() => {
    load();
    const h = setInterval(load, 1500);
    return () => clearInterval(h);
  }, [load]);

  const ready = !!p;
  useEffect(() => {
    const el = board.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / 1280));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready]);

  async function patch(body: any) {
    try {
      const r = await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) return setErr('সেভ হয়নি, আবার চেষ্টা করুন');
      setP(await r.json());
      setErr('');
    } catch {
      setErr('কানেকশন নেই');
    }
  }

  if (!p) return <div className="ed"><style>{CSS}</style><p>লোড হচ্ছে…</p></div>;

  const ui = p.ui || {};
  const items: any[] = p.items || [];
  const list: any[] = ui.lowerList || [];
  const secs: any[] = ui.lowerSecs || [];
  const lower = ui.lower;
  const same = (x: any) => !!lower?.on && lower.name === x.name && (lower.sub || '') === (x.sub || '') && (lower.details || '') === (x.details || '') && (lower.cid || 0) === (x.cid || 0);
  const tag = list[sel];
  const box = { x: 0, y: 0, s: 1, ...(tag?.box || {}) };

  function goSlide(i: number) {
    patch({ currentIndex: i, ui: { cam: 0, blank: false } });
  }

  function tap(i: number) {
    const x = list[i];
    setSel(i);
    if (x.look === 'act') {
      const last = Math.max(0, items.length - 1);
      if (x.act === 'cam') patch({ ui: { cam: Number(x.arg) || 0, blank: false } });
      else if (x.act === 'next') goSlide(Math.min((p.currentIndex || 0) + 1, last));
      else if (x.act === 'prev') goSlide(Math.max(0, (p.currentIndex || 0) - 1));
      else if (x.act === 'blackout') patch({ ui: { blackout: !ui.blackout } });
      else if (x.act === 'stopAudio') patch({ ui: { audio: null } });
      else if (x.act === 'stopVideo') patch({ ui: { video: null } });
      return;
    }
    if (same(x)) {
      patch({ ui: { lower: { ...lower, ...((x.look === 'quiz' || /data-gif=/.test(x.code || '')) && !lower.reveal ? { reveal: true } : { on: false }) } } });
      return;
    }
    const img = x.look === 'slide' ? x.img || items[x.slide]?.image || '' : x.img;
    patch({ ui: { lower: { ...x, img, on: true, n: Date.now() } } });
  }

  function update(i: number, next: any) {
    const u: any = { lowerList: list.map((x, k) => (k === i ? next : x)) };
    if (same(list[i])) u.lower = { ...next, img: next.img || lower.img, on: true, n: lower.n };
    patch({ ui: u });
  }

  function setBox(key: 'x' | 'y' | 'w' | 'h', v: number) {
    if (!Number.isFinite(v)) return;
    const b = { ...box };
    if (key === 'w') b.s = Math.max(0.1, v / 1280);
    else if (key === 'h') b.s = Math.max(0.1, v / 720);
    else b[key] = v;
    update(sel, { ...tag, box: b });
  }

  const field = (name: string, value: string | number, save: (v: string) => void, type = 'text', wide = false) => (
    <label className={wide ? 'wide' : ''} key={`${sel}-${name}-${value}`}>
      {name}
      <input type={type} defaultValue={value} onBlur={(e) => e.target.value !== String(value) && save(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
    </label>
  );

  const row = (key: string, label: string, on: boolean, click: () => void, selected = false) => (
    <button key={key} className={selected ? 'row sel' : 'row'} onClick={click}>
      <span>{label}</span>
      {on && <i>● LIVE</i>}
    </button>
  );

  const groups = [...secs, { id: '', name: 'অন্যান্য ট্যাগ' }];

  return (
    <div className="ed">
      <style>{CSS}</style>
      <header>
        <a href="/home">← তালিকা</a>
        <b>{p.title}</b>
        {err && <span style={{ color: '#ff8a80' }}>{err}</span>}
        <a href={`/control/${params.id}`}>কন্ট্রোল</a>
        <a href={`/live/${params.id}`} target="_blank">লাইভ পেজ খুলুন</a>
        <button className={ui.blackout ? 'btn on' : 'btn'} onClick={() => patch({ ui: { blackout: !ui.blackout } })}>Blackout</button>
      </header>

      <aside className="l">
        <h4>স্ক্রিন</h4>
        {[1, 2, 3].map((n) => row(`c${n}`, `ক্যামেরা ${n}`, ui.cam === n, () => patch({ ui: { cam: ui.cam === n ? 0 : n, blank: false } })))}
        {row('bg', 'শুধু ব্যাকগ্রাউন্ড', !!ui.blank, () => patch({ ui: { blank: !ui.blank, cam: 0 } }))}
        {items.length > 0 && <h4>স্লাইড</h4>}
        {items.map((s, i) => row(`s${i}`, s.title || `স্লাইড ${i + 1}`, i === p.currentIndex && !ui.cam && !ui.blank, () => goSlide(i)))}
        {groups.map((g) => {
          const mine = list.map((x, i) => [x, i] as const).filter(([x]) => (secs.some((s) => s.id === x.sec) ? x.sec : '') === g.id);
          if (!mine.length) return null;
          return (
            <div key={g.id || 'none'}>
              <h4>{g.name}</h4>
              {mine.map(([x, i]) => row(`t${i}`, x.name, same(x), () => tap(i), sel === i))}
            </div>
          );
        })}
        <h4>ওভারলে</h4>
        {(['banner', 'ticker'] as const).map((k) => row(k, k === 'banner' ? 'ঘোষণা বার' : 'স্ক্রলিং লেখা', !!ui[k]?.on, () => ui[k]?.text && patch({ ui: { [k]: { ...ui[k], on: !ui[k].on } } })))}
        <div className="g"><button className="btn wide" onClick={() => setEdit(-1)}>+ নতুন ট্যাগ</button></div>
      </aside>

      <main>
        <div className="frame">
          <small>লাইভ আর্টবোর্ড 1280 × 720, জুম {Math.round(scale * 100)}%</small>
          <div className="board" ref={board}>
            <iframe title="লাইভ প্রিভিউ" src={`/live/${params.id}?mon=1&pv=1`} style={{ transform: `scale(${scale})` }} />
          </div>
        </div>
      </main>

      <aside className="r">
        {!tag || tag.look === 'act' ? (
          <p>বাম পাশ থেকে একটা ট্যাগে ক্লিক করুন। লাইভে দেখাবে, আর এখানে তার সেটিংস আসবে।</p>
        ) : (
          <>
            <h4>অবস্থান ও আকার</h4>
            <div className="g">
              {field('X', box.x, (v) => setBox('x', Number(v)), 'number')}
              {field('Y', box.y, (v) => setBox('y', Number(v)), 'number')}
              {field('W', Math.round(1280 * box.s), (v) => setBox('w', Number(v)), 'number')}
              {field('H', Math.round(720 * box.s), (v) => setBox('h', Number(v)), 'number')}
              <button className="btn wide" onClick={() => update(sel, { ...tag, box: null })}>আগের জায়গায় ফেরান</button>
            </div>
            <h4>লেখা</h4>
            <div className="g">
              {field('নাম', tag.name || '', (v) => update(sel, { ...tag, name: v }), 'text', true)}
              {field('পদবি', tag.sub || '', (v) => update(sel, { ...tag, sub: v }), 'text', true)}
              <button className="btn wide" onClick={() => setEdit(sel)}>ফন্ট, রং, অ্যানিমেশন…</button>
            </div>
          </>
        )}
      </aside>

      {edit !== null && (
        <TagEditModal
          init={edit >= 0 ? list[edit] : null}
          live={edit >= 0 && same(list[edit])}
          onClose={() => setEdit(null)}
          onSave={(cfg) => {
            if (edit >= 0) update(edit, cfg);
            else patch({ ui: { lowerList: [...list, cfg] } });
            setEdit(null);
          }}
          onDelete={edit >= 0 ? () => {
            patch({ ui: { lowerList: list.filter((_, k) => k !== edit), ...(same(list[edit]) ? { lower: { ...lower, on: false } } : {}) } });
            setSel(-1);
            setEdit(null);
          } : undefined}
        />
      )}
    </div>
  );
}
