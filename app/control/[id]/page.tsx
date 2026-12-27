'use client';
import ControlBubble from '@/components/ControlBubble';
import ControlAudio from '@/components/ControlAudio';
import ControlVideo from '@/components/ControlVideo';
import TagEditModal from '@/components/TagEditModal';
import ControlPreview from '@/components/ControlPreview';
import ImageUpload from '@/components/ImageUpload';
import EditToggle from '@/components/EditToggle';
import OverlayEditor from '@/components/OverlayEditor';
import TagSections from '@/components/TagSections';
import { usePlaySection } from '@/lib/usePlaySection';
import { useSchedule } from '@/lib/useSchedule';
import ScheduleBar from '@/components/ScheduleBar';
import TeamChat from '@/components/TeamChat';
import ActionAdd from '@/components/ActionAdd';
import QuizTab from '@/components/QuizTab';
import CopyTag from '@/components/CopyTag';
import CameraPopup from '@/components/CameraPopup';
import WebTab from '@/components/WebTab';
import RemoteQR from '@/components/RemoteQR';
import SizePanel from '@/components/SizePanel';
import '../../editor.css';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

type P = {
  title: string;
  items: { title: string }[];
  currentIndex: number;
  isLive: boolean;
  ui?: {
    cam?: number;
    blackout?: boolean;
    banner?: { text: string; on: boolean };
    ticker?: { text: string; on: boolean; speed?: number };
    lower?: any;
    lowerList?: any[];
  };
};

type Tab = 'main' | 'tags' | 'slides' | 'over' | 'audio' | 'video' | 'quiz' | 'web';

const CSS = `
.ctl{min-height:100vh;background:#0b1020;color:#fff;font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif;padding-bottom:96px}
.ctl .top{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;padding:10px 14px;background:rgba(11,16,32,.96);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-bottom:1px solid #1d2748}
.ctl .top .t{flex:1;min-width:0}
.ctl .top .t b{display:block;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ctl .top .t span{font-size:12px;font-weight:700;color:#8b95b8}
.ctl .top .t span.live{color:#ff5a5a}
.ctl .top .cambtn{all:unset;box-sizing:border-box;flex:none;width:44px;height:44px;border-radius:50%;background:#1b2340;display:flex;align-items:center;justify-content:center;font-size:20px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ctl .top .cambtn:active{transform:scale(.95)}
.ctl .body{padding:14px}
.ctl .sec{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8b95b8;margin:20px 0 8px}
.ctl .sec:first-child{margin-top:2px}
.ctl .g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ctl .g4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.ctl .g1{display:grid;grid-template-columns:1fr;gap:8px}
.ctl .b{all:unset;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;min-height:72px;padding:10px 12px;border-radius:14px;background:#1b2340;color:#fff;font-size:17px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;min-width:0}
.ctl .b:active{transform:scale(.97)}
.ctl .b.on{background:linear-gradient(135deg,#f5c04a,#e8913a);color:#111}
.ctl .b.d{background:#3a1620;color:#ff9aa8}
.ctl .b.d.on{background:#d22;color:#fff}
.ctl .b.s{min-height:52px;font-size:15px}
.ctl .b.sq{min-height:60px;font-size:16px}
.ctl .b.go{min-height:44px;padding:6px 16px;font-size:15px;border-radius:99px;background:#1b2340}
.ctl .b.go.on{background:#d22;color:#fff}
.ctl .b[disabled]{opacity:.35;pointer-events:none}
.ctl .nm{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ctl .sm{max-width:100%;font-size:13px;font-weight:400;opacity:.8;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ctl .b.row{flex-direction:row;justify-content:flex-start;text-align:left;gap:12px;min-height:56px;font-size:16px}
.ctl .b.row .n{flex:none;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font-size:14px}
.ctl .b.row.on .n{background:rgba(0,0,0,.2)}
.ctl .b.row .tx{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ctl .note{color:#8b95b8;font-size:14px;line-height:1.5;margin:6px 0}
.ctl .err{color:#ff9aa8;font-size:14px;margin:8px 0 0}
.ctl .nav{position:fixed;left:0;right:0;bottom:0;z-index:6;display:flex;background:#10172e;border-top:1px solid #1d2748;padding-bottom:env(safe-area-inset-bottom,0px)}
.ctl .nav button{all:unset;box-sizing:border-box;flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px;font-size:12px;color:#8b95b8;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ctl .nav button.on{color:#f5c04a;font-weight:700}
.ctl .nav .ic{font-size:20px;line-height:1}
`;

function B(props: {
  on?: boolean;
  danger?: boolean;
  size?: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const cls = ['b', props.on ? 'on' : '', props.danger ? 'd' : '', props.size || '']
    .filter(Boolean)
    .join(' ');
  return (
    <button className={cls} disabled={props.disabled} onClick={props.onClick}>
      {props.children}
    </button>
  );
}

const LOOPS: (number[] | null)[] = [[5, 2.5], [15, 2.5], [30, 2.5], [60, 2.5]];

export default function Control({ params }: { params: { id: string } }) {
  const [p, setP] = useState<P | null>(null);
  const [err, setErr] = useState('');
  const [auto, setAuto] = useState(0);
  const [tab, setTab] = useState<Tab>('main');
  const [skew, setSkew] = useState(0);
  const timer = useRef<any>(null);
  const [loopI, setLoopI] = useState(2);
  const loopT = useRef<any>(null);
  const loopTag = useRef(-1);
  const newSec = useRef('');
  const [tagEdit, setTagEdit] = useState<number | null>(null);
  const [camOpen, setCamOpen] = useState(false);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(min-width:1024px)');
    const on = () => setWide(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  const { playSec, playSection, stopPlay } = usePlaySection((p as any)?.ui?.lowerList || [], (p as any)?.ui?.lowerSecs || [], patch, () => { clearTimeout(timer.current); clearTimeout(loopT.current); loopTag.current = -1; sched.stop(false); }, goSlide);
  const sched = useSchedule((p as any)?.ui, (p as any)?.ui?.lowerList || [], patch, skew, () => { stopPlay(false); clearTimeout(timer.current); clearTimeout(loopT.current); loopTag.current = -1; }, goSlide);
  useEffect(() => () => clearTimeout(loopT.current), []);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/programs/${params.id}`, { cache: 'no-store' });
      if (r.ok) { const d = await r.json(); setP(d); setSkew(new Date(d.serverNow).getTime() - Date.now()); }
    } catch {}
  }, [params.id]);

  useEffect(() => {
    load();
    const h = setInterval(load, 1500);
    return () => {
      clearInterval(h);
      clearTimeout(timer.current);
    };
  }, [load]);

  async function patch(body: any) {
    const l = body?.ui?.lower;
    if (l?.look === 'slide' && p) {
      const it: any = p.items?.find((s: any) => s.title === l.name) || p.items?.[l.slide];
      body = { ...body, ui: { ...body.ui, lower: { ...l, img: l.img || it?.image || '' } } };
    }
    try {
      const r = await fetch(`/api/programs/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (r.ok) {
        setP(await r.json());
        setErr('');
      } else {
        setErr('Could not save. Try again.');
      }
    } catch {
      setErr('No connection.');
    }
  }

  if (!p) {
    return (
      <main className="ctl">
        <style>{CSS}</style>
        <div className="body"><p className="note">Loading…</p></div>
      </main>
    );
  }

  const ui = p.ui || {};
  const items = p.items || [];
  const slideOf = (x: any) => {
    const t = items[x.slide];
    if (t && (t.title === x.name || !t.title)) return x.slide as number;
    const f = items.findIndex((s: any) => s.title === x.name);
    return f >= 0 ? f : Math.min(x.slide || 0, Math.max(0, items.length - 1));
  };
  const idx = p.currentIndex || 0;
  const last = items.length - 1;
  const lower = ui.lower;
  const list = ui.lowerList || [];

  const activeTag = list.findIndex(
    (x: any) =>
      lower &&
      lower.on &&
      lower.name === x.name &&
      (lower.sub || '') === (x.sub || '') &&
      (lower.details || '') === (x.details || '') && (lower.cid || 0) === (x.cid || 0)
  );

  function tapTag(i: number) {
    stopPlay(false);
    sched.stop(false);
    clearTimeout(timer.current);
    const x = list[i];
    if (x?.look === 'act') {
      goSlide(x);
      return;
    }
    if (loopTag.current === i) {
      clearTimeout(loopT.current);
      loopTag.current = -1;
      patch({ ui: { lower: { ...lower, on: false } } });
      return;
    }
    clearTimeout(loopT.current);
    if (activeTag === i && (x?.look === 'quiz' || /data-gif=/.test(x?.code || '')) && !lower?.reveal) {
      patch({ ui: { lower: { ...lower, reveal: true } } }); // second tap shows the answer
      return;
    }
    if (activeTag === i) {
      patch({ ui: { lower: { ...lower, on: false } } });
      return;
    }
    const n = Date.now();
    patch({ ui: { lower: { ...x, on: true, n } } });
    if (auto > 0) {
      timer.current = setTimeout(() => patch({ ui: { lower: { ...x, on: false, n } } }), auto * 1000);
    }
  }

  // shown = tag already on screen, so don't replay its entry animation
  function runLoop(x: any, i: number, li = loopI, shown = false) {
    const [s, h] = LOOPS[li] as number[];
    loopTag.current = i;
    const wait = (n: number) => {
      loopT.current = setTimeout(() => {
        patch({ ui: { lower: { ...x, on: false, n } } });
        loopT.current = setTimeout(cycle, h * 1000);
      }, s * 1000);
    };
    const cycle = () => {
      const n = Date.now();
      patch({ ui: { lower: { ...x, on: true, n } } });
      wait(n);
    };
    if (shown) wait(lower.n);
    else cycle();
  }

  function tapLoop(i: number) {
    stopPlay(false);
    sched.stop(false);
    clearTimeout(timer.current);
    if (loopTag.current === i) {
      hideTag();
      return;
    }
    clearTimeout(loopT.current);
    runLoop(list[i], i, loopI, activeTag === i);
  }

  function hideTag() {
    stopPlay(false);
    sched.stop(false);
    clearTimeout(loopT.current);
    loopTag.current = -1;
    clearTimeout(timer.current);
    if (lower) patch({ ui: { lower: { ...lower, on: false } } });
  }

  function hideAll() {
    clearTimeout(loopT.current);
    loopTag.current = -1;
    clearTimeout(timer.current);
    const u: any = {};
    if (ui.lower) u.lower = { ...ui.lower, on: false };
    if (ui.banner) u.banner = { ...ui.banner, on: false };
    if ((ui as any).greet) (u as any).greet = { ...(ui as any).greet, on: false };
    if (ui.ticker) u.ticker = { ...ui.ticker, on: false };
    patch({ ui: u });
  }

  function saveTag(cfg: any) {
    const i = tagEdit ?? -1;
    clearTimeout(timer.current);
    clearTimeout(loopT.current);
    loopTag.current = -1;
    const next = i >= 0 ? list.map((x: any, k: number) => (k === i ? cfg : x)) : [...list, { ...cfg, sec: newSec.current }];
    const u: any = { lowerList: next };
    if (i >= 0 && i === activeTag && lower) u.lower = { ...cfg, on: true, n: lower.n };
    patch({ ui: u });
    setTagEdit(null);
  }

  function moveTag(from: number, sec: string, to: number) {
    const moved = { ...list[from], sec };
    const next = list.slice();
    next.splice(from, 1);
    next.splice(to < 0 ? next.length : to, 0, moved);
    const k = loopTag.current;
    if (k >= 0) loopTag.current = next.indexOf(k === from ? moved : list[k]);
    setP((o) => (o ? { ...o, ui: { ...o.ui, lowerList: next } } : o));
    patch({ ui: { lowerList: next } });
  }

  function addSlideTags(ids: number[]) {
    const add = ids
      .filter((k) => items[k] && !list.some((t: any) => t.look === 'slide' && t.slide === k))
      .map((k) => ({ name: items[k].title || 'স্লাইড ' + (k + 1), look: 'slide', slide: k, sec: '', cid: Date.now() + k }));
    if (add.length) patch({ ui: { lowerList: [...list, ...add] } });
  }

  // ছবি আপলোড করলে সরাসরি ছবির ট্যাগ হয় (স্লাইড আর নেই)
  function addImageTags(s: { title: string; image: string }[]) {
    const add = s.map((x, k) => ({ name: x.title || 'ছবি', look: 'slide', img: x.image, sec: '', cid: Date.now() + k }));
    if (add.length) patch({ ui: { lowerList: [...list, ...add] } });
  }

  function goSlide(x: any) {
    const to = (i: number) => patch({ currentIndex: i, ui: { cam: 0, blank: false } });
    if (x.look === 'slide') return to(slideOf(x));
    if (x.act === 'cam') patch({ ui: { cam: Number(x.arg) || 0, blank: false } });
    else if (x.act === 'next') to(Math.min(idx + 1, Math.max(0, items.length - 1)));
    else if (x.act === 'prev') to(Math.max(0, idx - 1));
    else if (x.act === 'blackout') patch({ ui: { blackout: !ui.blackout } });
    else if (x.act === 'stopAudio') patch({ ui: { audio: null } });
    else if (x.act === 'stopVideo') patch({ ui: { video: null } });
  }

  function delTag(i: number) {
    clearTimeout(timer.current);
    clearTimeout(loopT.current);
    loopTag.current = -1;
    const u: any = { lowerList: list.filter((_: any, k: number) => k !== i) };
    if (i === activeTag && lower) u.lower = { ...lower, on: false };
    patch({ ui: u });
    setTagEdit(null);
  }

  // applies to the tag that is already showing
  function cycleAuto() {
    const a = auto === 0 ? 8 : auto === 8 ? 15 : 0;
    setAuto(a);
    clearTimeout(timer.current);
    if (a === 0 || (!lower?.on && loopTag.current < 0)) return;
    clearTimeout(loopT.current);
    loopTag.current = -1;
    const x = lower;
    timer.current = setTimeout(() => patch({ ui: { lower: { ...x, on: false } } }), a * 1000);
  }

  function cycleLoop() {
    const li = (loopI + 1) % LOOPS.length;
    setLoopI(li);
    const i = loopTag.current >= 0 ? loopTag.current : activeTag;
    if (i < 0) return;
    clearTimeout(timer.current);
    clearTimeout(loopT.current);
    runLoop(list[i], i, li, activeTag === i);
  }

  const tabs: [Tab, string, string][] = [
    ['main', '🎛', 'Main'],
    ['tags', '🏷', 'Tags'],
    ['quiz', '❓', 'Quiz'],
    ['slides', '🖼', 'Images'],
    ['over', '📢', 'Overlays'],
    ['audio', '🎵', 'Audio'],
    ['video', '🎬', 'Video'],
    ['web', '🌐', 'Web'],
  ];

  return (
    <main className="ctl ed">
      <style>{CSS}</style>

      <div className="top">
        <a href="/home" aria-label="প্রোগ্রাম লিস্ট" style={{ color: 'inherit', textDecoration: 'none', fontSize: 22, padding: '0 10px' }}>Back</a>
        <div className="t">
          <b>Editor: {p.title}</b>
        </div>
        <EditToggle />
        <RemoteQR id={params.id} />
        <button className="cambtn" aria-label="Camera" onClick={() => setCamOpen(true)}>Camera</button>
      </div>

      <CameraPopup open={camOpen} onClose={() => setCamOpen(false)} />

      <div className="pane-center"><ControlPreview id={params.id} /><SizePanel sizes={(ui as any).sizes} onSave={(s) => patch({ ui: { sizes: s } } as any)} /></div>

      <div className="body">
        {err && <p className="err">{err}</p>}

        {(wide || tab === 'tags') && (
          <div className="pane-left">
            <ScheduleBar sched={sched} ui={ui} list={list} patch={patch} skew={skew} />
            <ActionAdd onAdd={(a) => patch({ ui: { lowerList: [...list, a] } })} />
            <div className="sec">Name tags</div>
            {list.length === 0 && (
              <p className="note">No saved names yet. Tap "+ New tag" below to add one.</p>
            )}
            <div className="g2">
          <B on={!!(ui as any).blank} onClick={() => patch({ ui: { blank: !(ui as any).blank, cam: 0 } })}><span className="nm">Background only</span><span className="sm">{(ui as any).blank ? "ON, tap to show slide" : "Show only background"}</span></B>
            </div>
            <TagSections tags={list} secs={(ui as any).lowerSecs || []} onMove={moveTag} onPlay={playSection} playing={playSec} onAdd={(sec) => { newSec.current = sec; setTagEdit(-1); }} onAssign={(sec, picked) => patch({ ui: { lowerList: list.map((x: any, i: number) => (picked.includes(i) ? { ...x, sec } : x.sec === sec ? { ...x, sec: '' } : x)) } })} onSecs={(s) => patch({ ui: { lowerSecs: s } })} renderTag={(i, handle) => { const x = list[i]; return (
                <div key={i} data-tag={i} style={{ position: "relative" }}><B on={activeTag === i || loopTag.current === i || (x.act === 'cam' && ui.cam === Number(x.arg))} onClick={() => tapTag(i)}>
                  <span className="nm">{x.name}</span>
                  {x.sub ? <span className="sm">{x.sub}</span> : null}
                </B>
                <button onClick={() => setTagEdit(i)} style={{ position: "absolute", top: 6, left: 6, padding: "4px 8px", borderRadius: 8, border: 0, cursor: "pointer", background: "rgba(255,255,255,.15)", color: "#fff" }}>Edit</button>
                <button onClick={() => tapLoop(i)} style={{ position: "absolute", top: 6, right: 6, padding: "4px 8px", borderRadius: 8, border: 0, cursor: "pointer", background: loopTag.current === i ? "#f5c04a" : "rgba(255,255,255,.15)", color: "#fff" }}>Loop</button>
                <CopyTag secs={(ui as any).lowerSecs || []} onPick={(sec) => patch({ ui: { lowerList: [...list, { ...list[i], sec, cid: Date.now() }] } })} />{handle}
              </div>
            ); }} />
            <div className="g1" style={{ marginTop: 10 }}>
              <B size="s" onClick={() => { newSec.current = ''; setTagEdit(-1); }}>+ New tag</B>
            </div>
            <div className="sec">Options</div>
            <div className="g2">
              <B size="s" danger disabled={!(lower && lower.on)} onClick={hideTag}>Hide tag</B>
              <B size="s" onClick={cycleAuto}>Auto hide: {auto ? `${auto}s` : 'off'}</B>
              <B size="s" on={!!LOOPS[loopI]} onClick={cycleLoop}>Loop time: {LOOPS[loopI] ? `${LOOPS[loopI]![0]}s` : "30s"}</B>
            </div>
          </div>
        )}

        <div className="pane-right">
        {tab === 'main' && (
          <>
            <div className="sec">Camera</div>
            <div className="g4">
              <B size="sq" disabled={!ui.cam} onClick={() => patch({ ui: { cam: 0, blank: false } })}>Off</B>
              {[1, 2, 3].map((n) => (
                <B key={n} size="sq" on={ui.cam === n} onClick={() => patch({ ui: { cam: n, blank: false } })}>Cam {n}</B>
              ))}
            </div>

            <ControlBubble ui={ui} patch={patch} />
            <div className="sec">Screen</div>
            <div className="g1">
              <B danger on={!!ui.blackout} onClick={() => patch({ ui: { blackout: !ui.blackout } })}>
                {ui.blackout ? 'Blackout is ON, tap to show' : 'Blackout'}
              </B>
            </div>
          </>
        )}

        {tab === 'slides' && (
          <>
            <div className="sec">ছবির ট্যাগ</div>
            <p className="note">ছবি আপলোড করলে বা লিংক দিলে সেটা সরাসরি ট্যাগ বাটন হয়ে Tags ট্যাবে যাবে। সেখান থেকে চাপলে ছবি দেখাবে।</p>
            <ImageUpload onDone={(s) => addImageTags(s)} />
            <div className="g1">
              {list.map((x: any, i: number) =>
                x.look === 'slide' ? (
                  <div key={x.cid || i} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <img src={x.img || (items[x.slide] as any)?.image || ''} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 10, flex: 'none' }} />
                    <div style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{x.name}</div>
                    <button className="b s" style={{ width: 52, flex: 'none' }} aria-label="Delete" onClick={() => { if (window.confirm(`"${x.name}" মুছবেন?`)) delTag(i); }}>Delete</button>
                  </div>
                ) : null
              )}
            </div>
          </>
        )}

        <div style={{ display: tab === 'web' ? 'block' : 'none' }}><WebTab ui={ui} patch={patch} skew={skew} /></div>
        {tab === 'quiz' && <QuizTab ui={ui} patch={patch} before={() => { stopPlay(false); sched.stop(false); clearTimeout(timer.current); clearTimeout(loopT.current); loopTag.current = -1; }} />}
        {tab === 'audio' && <ControlAudio ui={ui} patch={patch} skew={skew} />}
        {tab === 'video' && <ControlVideo ui={ui} patch={patch} skew={skew} />}
        {tab === 'over' && (
          <>
            <div className="sec">Announcement bar</div>
            <div className="g1">
              <B
                on={!!ui.banner?.on}
                disabled={!ui.banner?.text}
                onClick={() => patch({ ui: { banner: { text: ui.banner?.text || '', on: !ui.banner?.on } } })}
              >
                <span className="nm">{ui.banner?.on ? 'Banner ON' : 'Banner off'}</span>
                {ui.banner?.text ? <span className="sm">{ui.banner.text}</span> : null}
              </B>
            </div>

            <OverlayEditor label="Edit banner text" value={ui.banner} onSave={(v) => patch({ ui: { banner: v } })} />

            <div className="sec">Scrolling text</div>
            <div className="g1">
              <B
                on={!!ui.ticker?.on}
                disabled={!ui.ticker?.text}
                onClick={() => patch({ ui: { ticker: { ...ui.ticker, text: ui.ticker?.text || '', on: !ui.ticker?.on } } })}
              >
                <span className="nm">{ui.ticker?.on ? 'Scrolling text ON' : 'Scrolling text off'}</span>
                {ui.ticker?.text ? <span className="sm">{ui.ticker.text}</span> : null}
              </B>
            </div>

            <OverlayEditor label="Edit scrolling text" value={ui.ticker} speed onSave={(v) => patch({ ui: { ticker: v } })} />

            <div className="sec">সাজানো লেখা</div>
            <div className="g1">
              <B on={!!(ui as any).greet?.on} disabled={!(ui as any).greet?.text} onClick={() => patch({ ui: { greet: { ...(ui as any).greet, on: !(ui as any).greet?.on } } as any })}>
                {(ui as any).greet?.on ? 'সাজানো লেখা ON' : 'সাজানো লেখা off'}
              </B>
            </div>
            <OverlayEditor label="প্রতি লেখার মাঝে একটা ফাঁকা লাইন দিন, তারপর Save" speed value={(ui as any).greet} onSave={(v) => patch({ ui: { greet: v } as any })} />

            <div className="sec">LIVE badge</div>
            <div className="g1">
              <B on={!!(ui as any).hideLive} onClick={() => patch({ ui: { hideLive: !(ui as any).hideLive } })}>
                {(ui as any).hideLive ? 'LIVE badge hidden, tap to show' : 'Hide LIVE badge'}
              </B>
            </div>

            <div className="sec">Background title</div>
            <div className="g1">
              <B on={!!(ui as any).hideTitle} onClick={() => patch({ ui: { hideTitle: !(ui as any).hideTitle } })}>
                {(ui as any).hideTitle ? 'Title hidden, tap to show' : 'Hide background title'}
              </B>
            </div>

            <div className="sec">Clear</div>
            <div className="g1">
              <B danger onClick={hideAll}>Hide all overlays</B>
            </div>
            <p className="note">Edit the banner and scrolling text above. Changes show on screen right away.</p>
          </>
        )}
        </div>
      </div>

      {tagEdit !== null && (
        <TagEditModal
          init={tagEdit >= 0 ? list[tagEdit] : null}
          live={tagEdit >= 0 && tagEdit === activeTag}
          onSave={saveTag}
          onDelete={tagEdit >= 0 ? () => delTag(tagEdit) : undefined}
          onClose={() => setTagEdit(null)}
        />
      )}

      <nav className="nav">
        {tabs.filter(([k]) => !wide || k !== 'tags').map(([k, ic, label]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            
            {label}
          </button>
        ))}
      </nav>
      <TeamChat programId={params.id} />
    </main>
  );
}
