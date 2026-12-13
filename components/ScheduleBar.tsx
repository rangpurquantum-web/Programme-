'use client';
import { useState } from 'react';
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

export default function ScheduleBar({ sched, ui, list, patch }: { sched: any; ui: any; list: any[]; patch: (b: any) => any }) {
  const [open, setOpen] = useState(false);
  const [tagI, setTagI] = useState(0);
  const [pick, setPick] = useState('');
  const [mode, setMode] = useState<'end' | 'time'>('time');
  const [secs, setSecs] = useState('8');
  const [busy, setBusy] = useState(false);
  const steps: Step[] = sched.steps;
  const audios: { name: string; url: string }[] = ui?.audioList || [];
  const videos: { name: string; url: string }[] = ui?.videoList || [];
  const save = (next: Step[]) => patch({ ui: { schedule: next } });

  async function add() {
    if (!list[tagI]) return;
    setBusy(true);
    let media: Media | undefined;
    if (pick) {
      const kind = pick[0] === 'v' ? 'video' : 'audio';
      const it = (kind === 'video' ? videos : audios)[Number(pick.slice(1))];
      if (it) media = { kind, name: it.name, url: it.url, dur: Math.ceil(await probe(it.url, kind)) };
    }
    setBusy(false);
    const m = media && mode === 'end' && media.dur > 0 ? 'end' : 'time';
    save([...steps, { tag: list[tagI], media, mode: m, secs: Math.max(1, Number(secs) || 8) }]);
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
          🗓 Schedule ({steps.length}){sched.playing ? ` · ধাপ ${sched.at + 1}/${steps.length}` : ''}
        </button>
        <button className={`b s${sched.playing ? ' on' : ''}`} style={{ width: 64 }} disabled={!steps.length} onClick={() => (sched.playing ? sched.stop() : sched.play())}>
          {sched.playing ? '⏹' : '▶'}
        </button>
      </div>
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 55, background: 'rgba(0,0,0,.7)', display: 'flex', alignItems: 'flex-end' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxHeight: '85vh', overflow: 'auto', background: '#141b34', color: '#fff', borderRadius: '18px 18px 0 0', padding: 16, boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <b style={{ flex: 1, fontSize: 17 }}>🗓 Schedule</b>
              <button style={small} onClick={() => setOpen(false)}>✕</button>
            </div>
            {!steps.length && <p className="note">এখনো কোনো ধাপ নেই। নিচে থেকে যোগ করুন।</p>}
            {steps.map((s, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '8px 0', borderBottom: '1px solid #2a3560', background: sched.at === i ? 'rgba(245,192,74,.15)' : 'none' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700 }}>{i + 1}. {s.tag.name}</div>
                  <div style={{ fontSize: 12, color: '#8b95b8' }}>
                    {(s.media || s.audio) ? `${s.media?.kind === 'video' ? '🎬' : '🔊'} ${(s.media || s.audio)!.name} · ` : ''}{s.mode !== 'time' ? 'শেষ হলে' : `${s.secs} সেকেন্ড`}
                  </div>
                </div>
                <button style={small} onClick={() => move(i, -1)}>▲</button>
                <button style={small} onClick={() => move(i, 1)}>▼</button>
                <button style={small} onClick={() => save(steps.filter((_, k) => k !== i))}>✕</button>
              </div>
            ))}
            <div style={{ marginTop: 14, fontWeight: 700 }}>+ নতুন ধাপ</div>
            <select style={inp} value={tagI} onChange={(e) => setTagI(Number(e.target.value))}>
              {list.map((x, i) => <option key={i} value={i}>{x.name}</option>)}
            </select>
            <select style={inp} value={pick} onChange={(e) => { setPick(e.target.value); setMode(e.target.value ? 'end' : 'time'); }}>
              <option value="">অডিও/ভিডিও ছাড়া</option>
              {audios.map((a, i) => <option key={'a' + i} value={'a' + i}>🔊 {a.name}</option>)}
              {videos.map((v, i) => <option key={'v' + i} value={'v' + i}>🎬 {v.name}</option>)}
            </select>
            {pick && (
              <select style={inp} value={mode} onChange={(e) => setMode(e.target.value as any)}>
                <option value="end">অডিও/ভিডিও শেষ হলে পরের ধাপ</option>
                <option value="time">নির্দিষ্ট সময় পরে পরের ধাপ</option>
              </select>
            )}
            {(!pick || mode === 'time') && (
              <input style={inp} type="number" min={1} value={secs} onChange={(e) => setSecs(e.target.value)} placeholder="কত সেকেন্ড থাকবে" />
            )}
            <button className="b s" style={{ width: '100%', marginTop: 10 }} disabled={busy || !list.length} onClick={add}>
              {busy ? 'অডিওর সময় দেখা হচ্ছে…' : '+ ধাপ যোগ করুন'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
