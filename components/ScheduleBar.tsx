'use client';
import { useEffect, useRef, useState } from 'react';
import type { Media, Step } from '@/lib/useSchedule';

function probe(url: string, kind: 'audio' | 'video'): Promise<number> {
  return new Promise((resolve) => {
    const el: HTMLMediaElement = kind === 'video' ? document.createElement('video') : new Audio();
    const tm = setTimeout(() => resolve(0), 12000);
    el.preload = 'metadata';
    el.onloadedmetadata = () => { clearTimeout(tm); resolve(isFinite(el.duration) ? el.duration : 0); };
    el.onerror = () => { clearTimeout(tm); resolve(0); };
    el.src = url;
  });
}

const inp = { width: '100%', boxSizing: 'border-box', padding: 10, fontSize: 16, borderRadius: 8, border: '1px solid #2a3560', background: '#0b1020', color: '#fff', marginTop: 6 } as const;

export default function ScheduleBar({ sched, ui, list, patch, skew = 0 }: { sched: any; ui: any; list: any[]; patch: (b: any) => any; skew?: number }) {
  const [open, setOpen] = useState(false);
  const [what, setWhat] = useState('t0');
  const sections: { id: string; name: string }[] = ui?.lowerSecs || [];
  const [pick, setPick] = useState('');
  const [mode, setMode] = useState<'end' | 'time'>('time');
  const [secs, setSecs] = useState('8');
  const [busy, setBusy] = useState(false);
  const [loopSec, setLoopSec] = useState(true);
  const steps: Step[] = sched.steps;
  const audios: { name: string; url: string }[] = ui?.audioList || [];
  const videos: { name: string; url: string }[] = ui?.videoList || [];
  const save = (next: Step[]) => patch({ ui: { schedule: next } });
  const autoOn = !!ui?.schedAuto;
  const autoAt: string = ui?.schedAt || '08:00';
  const fired = useRef('');
  const latestSched = useRef(sched);
  latestSched.current = sched;
  const skewRef = useRef(skew);
  skewRef.current = skew;
  useEffect(() => {
    if (!autoOn) return;
    const [th, tm] = autoAt.split(':').map(Number);
    const target = (th || 0) * 60 + (tm || 0);
    // সার্ভারের (ইন্টারনেটের) ঘড়ি, রংপুর/ঢাকা সময়ে
    const dhaka = () => {
      const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(Date.now() + skewRef.current));
      const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
      return { day: g('year') + '-' + g('month') + '-' + g('day'), min: (g('hour') % 24) * 60 + g('minute') };
    };
    const armed = dhaka();
    const id = setInterval(() => {
      const n = dhaka();
      const diff = n.min - target;
      if (diff < 0 || diff > 10 || fired.current === n.day + autoAt) return;
      if (n.day === armed.day && armed.min > target) return;
      fired.current = n.day + autoAt;
      if (!latestSched.current.playing) latestSched.current.play();
    }, 1000);
    return () => clearInterval(id);
  }, [autoOn, autoAt]);

  async function add() {
    if (what[0] === 's') {
      const sec = sections.find((c) => c.id === what.slice(1));
      if (!sec) return;
      setBusy(true);
      let media: Media | undefined;
      if (pick) {
        const kind = pick[0] === 'v' ? 'video' : 'audio';
        const it = (kind === 'video' ? videos : audios)[Number(pick.slice(1))];
        if (it) media = { kind, name: it.name, url: it.url, dur: Math.ceil(await probe(it.url, kind)) };
      }
      setBusy(false);
      save([...steps, { section: sec.id, sectionName: sec.name, loop: loopSec, media, mode: media && mode === 'end' ? 'end' : 'time', secs: 8 }]);
      return;
    }
    const noTag = what === 'n';
    const tagI = Number(what.slice(1));
    if (noTag ? !pick : !list[tagI]) return;
    setBusy(true);
    let media: Media | undefined;
    if (pick) {
      const kind = pick[0] === 'v' ? 'video' : 'audio';
      const it = (kind === 'video' ? videos : audios)[Number(pick.slice(1))];
      if (it) media = { kind, name: it.name, url: it.url, dur: Math.ceil(await probe(it.url, kind)) };
    }
    setBusy(false);
    const m = media && mode === 'end' && media.dur > 0 ? 'end' : 'time';
    save([...steps, { tag: noTag ? undefined : list[tagI], media, mode: m, secs: Math.max(1, Number(secs) || 8) }]);
  }
  const move = (i: number, d: number) => {
    const n = steps.slice();
    const j = i + d;
    if (j < 0 || j >= n.length) return;
    [n[i], n[j]] = [n[j], n[i]];
    save(n);
  };

  const small = { border: 0, background: 'none', color: '#8b95b8', fontSize: 16, padding: '6px 8px', cursor: 'pointer' } as const;

  return (
    <>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
        <button className="b s" style={{ flex: 1 }} onClick={() => setOpen(true)}>
          Schedule ({steps.length}){sched.playing ? ` · ধাপ ${sched.at + 1}/${steps.length}` : ''}
        </button>
        <button className={`b s${sched.playing ? ' on' : ''}`} style={{ width: 64 }} disabled={!steps.length} onClick={() => (sched.playing ? sched.stop() : sched.play())}>
          {sched.playing ? 'Stop' : 'Play'}
        </button>
      </div>
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 55, background: 'rgba(0,0,0,.7)', display: 'flex', alignItems: 'flex-end' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxHeight: '85vh', overflow: 'auto', background: '#141b34', color: '#fff', borderRadius: '18px 18px 0 0', padding: 16, boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <b style={{ flex: 1, fontSize: 17 }}>Schedule</b>
              <button style={small} onClick={() => setOpen(false)}>Close</button>
            </div>
            <div style={{ marginTop: 10, padding: 10, borderRadius: 10, border: '1px solid #2a3560' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input type="checkbox" checked={autoOn} onChange={(e) => patch({ ui: { schedAuto: e.target.checked, schedAt: autoAt } })} style={{ width: 20, height: 20 }} />
                <span>নির্দিষ্ট সময়ে নিজে থেকে চালু হবে</span>
              </label>
              <input style={inp} type="time" value={autoAt} onChange={(e) => e.target.value && patch({ ui: { schedAt: e.target.value } })} />
              <p className="note">রংপুর (ঢাকা) সময়, ইন্টারনেটের (সার্ভারের) ঘড়ি দেখে। কন্ট্রোল পেজ খোলা থাকতে হবে। চালু করার পর যে সময় আসবে সেই সময়েই চলবে।</p>
            </div>
            {!steps.length && <p className="note">এখনো কোনো ধাপ নেই। নিচে থেকে যোগ করুন।</p>}
            {steps.map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '8px 0', borderBottom: '1px solid #2a3560', background: sched.at === i ? 'rgba(245,192,74,.15)' : 'none' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700 }}>{i + 1}. {s.section ? `${sections.find((c) => c.id === s.section)?.name || s.sectionName}` : s.tag ? s.tag.name : '(ট্যাগ ছাড়া)'}</div>
                  <div style={{ fontSize: 12, color: '#8b95b8' }}>
                    {s.section ? `সেকশনের ${list.filter((x) => x.sec === s.section).length}টা ট্যাগ${s.loop !== false ? ' · চলতেই থাকবে' : ''}${s.media ? ` · ${s.media.kind === 'video' ? '🎬' : '🔊'} ${s.media.name}` : ''}` : <>
                    {(s.media || s.audio) ? `${s.media?.kind === 'video' ? '🎬' : '🔊'} ${(s.media || s.audio)!.name} · ` : ''}{s.mode !== 'time' ? 'শেষ হলে' : `${s.secs} সেকেন্ড`}</>}
                  </div>
                </div>
                <button style={small} onClick={() => move(i, -1)}>Up</button>
                <button style={small} onClick={() => move(i, 1)}>Down</button>
                <button style={small} onClick={() => save(steps.filter((_, k) => k !== i))}>Close</button>
              </div>
            ))}
            <div style={{ marginTop: 14, fontWeight: 700 }}>+ নতুন ধাপ</div>
            <select style={inp} value={what} onChange={(e) => setWhat(e.target.value)}>
              <option value="n">ট্যাগ ছাড়া (শুধু অডিও/ভিডিও)</option>
              <optgroup label="ট্যাগ">
                {list.map((x, i) => <option key={i} value={'t' + i}>{x.name}</option>)}
              </optgroup>
              {sections.length > 0 && (
                <optgroup label="পুরো সেকশন">
                  {sections.map((c) => <option key={c.id} value={'s' + c.id}>{c.name}</option>)}
                </optgroup>
              )}
            </select>
            <select style={inp} value={pick} onChange={(e) => { setPick(e.target.value); setMode(e.target.value ? 'end' : 'time'); }}>
              <option value="">অডিও/ভিডিও ছাড়া</option>
              {audios.map((a, i) => <option key={'a' + i} value={'a' + i}>{a.name}</option>)}
              {videos.map((v, i) => <option key={'v' + i} value={'v' + i}>{v.name}</option>)}
            </select>
            {what[0] === 's' && (
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10 }}>
                <input type="checkbox" checked={loopSec} onChange={(e) => setLoopSec(e.target.checked)} style={{ width: 20, height: 20 }} />
                <span>সেকশন চলতেই থাকবে (ঘুরে ঘুরে)</span>
              </label>
            )}
            {pick && (
              <select style={inp} value={mode} onChange={(e) => setMode(e.target.value as any)}>
                {what[0] === 's' && loopSec ? (
                  <>
                    <option value="end">অডিও/ভিডিও শেষ হলে পরের ধাপ (ততক্ষণ সেকশন ঘুরবে)</option>
                    <option value="time">পরের ধাপে যাবে না, Stop না চাপা পর্যন্ত চলবে</option>
                  </>
                ) : what[0] === 's' ? (
                  <>
                    <option value="end">সেকশন আর অডিও/ভিডিও দুটোই শেষ হলে পরের ধাপ</option>
                    <option value="time">সেকশনের সব ট্যাগ শেষ হলে পরের ধাপ (অডিও/ভিডিও কেটে যাবে)</option>
                  </>
                ) : (
                  <>
                    <option value="end">অডিও/ভিডিও শেষ হলে পরের ধাপ</option>
                    <option value="time">নির্দিষ্ট সময় পরে পরের ধাপ</option>
                  </>
                )}
              </select>
            )}
            {what[0] !== 's' && (!pick || mode === 'time') && (
              <input style={inp} type="number" min={1} value={secs} onChange={(e) => setSecs(e.target.value)} placeholder="কত সেকেন্ড থাকবে" />
            )}
            <button className="b s" style={{ width: '100%', marginTop: 10 }} disabled={busy || (what === 'n' && !pick)} onClick={add}>
              {busy ? 'অডিওর সময় দেখা হচ্ছে…' : '+ ধাপ যোগ করুন'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
