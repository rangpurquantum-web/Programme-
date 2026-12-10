'use client';
import { useEffect, useState } from 'react';
import type { MouseEvent } from 'react';
import MediaAddModal from './MediaAddModal';

type Item = { name: string; url: string };

function probe(url: string): Promise<number> {
  return new Promise((resolve) => {
    const el = document.createElement('video');
    let done = false;
    let tm: any;
    const end = (n: number) => {
      if (done) return;
      done = true;
      clearTimeout(tm);
      el.removeAttribute('src');
      el.load();
      resolve(n);
    };
    tm = setTimeout(() => end(0), 12000);
    el.preload = 'metadata';
    el.onloadedmetadata = () => end(isFinite(el.duration) ? el.duration : 0);
    el.onerror = () => end(0);
    el.src = url;
  });
}

const fmt = (x: number) => {
  const s = Math.max(0, Math.floor(x));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export default function ControlVideo({ ui, patch, skew }: { ui: any; patch: (b: any) => any; skew: number }) {
  const a = ui?.video;
  const list: Item[] = ui?.videoList || [];
  const [, tick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<number | null>(null);

  useEffect(() => {
    const h = setInterval(() => tick((x) => x + 1), 400);
    return () => clearInterval(h);
  }, []);

  const srv = () => Date.now() + skew;
  const has = !!(a && a.url);
  const pos = has && a.loop && a.dur ? (a.playing ? a.off + (srv() - a.at) / 1000 : a.off) % a.dur : has ? Math.min(a.dur || 1e9, Math.max(0, a.playing ? a.off + (srv() - a.at) / 1000 : a.off)) : 0;
  const ended = !!(has && a.dur && a.playing && pos >= a.dur);
  const playing = !!(has && a.playing && !ended);
  const vol = has && typeof a.vol === 'number' ? a.vol : 1;
  const saved = typeof ui?.videoVol === 'number' ? ui.videoVol : 1;

  const upd = (p: any) => {
    if (!has) return;
    patch({ ui: { video: { ...a, off: pos, at: srv(), ...p } } });
  };

  async function start(it: Item, loop = false) {
    if (busy) return;
    setBusy(true);
    const dur = await probe(it.url);
    setBusy(false);
    patch({
      ui: {
        video: { url: it.url, name: it.name, dur: Math.ceil(dur), playing: true, off: 0, at: srv(), vol: has ? vol : saved, n: Date.now(), loop },
      },
    });
  }

  function seek(e: MouseEvent<HTMLDivElement>) {
    if (!has || !a.dur) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * a.dur;
    upd({ off: Math.max(0, Math.min(a.dur - 0.5, x)) });
  }

  const jump = (d: number) => {
    const t = pos + d;
    upd({ off: Math.max(0, a.dur ? Math.min(a.dur - 0.5, t) : t) });
  };

  function saveItem(it: Item) {
    const i = edit ?? -1;
    patch({ ui: { videoList: i >= 0 ? list.map((x, k) => (k === i ? it : x)) : [...list, it] } });
    setEdit(null);
  }

  function delItem(i: number) {
    patch({ ui: { videoList: list.filter((_, k) => k !== i) } });
    setEdit(null);
  }

  const toggle = () => (ended ? upd({ off: 0, playing: true }) : upd({ playing: !playing }));
  const setVol = (v: number, keep = false) => {
    if (!has) return;
    const n = Math.max(0, Math.min(3, Math.round(v * 10) / 10));
    patch({ ui: { video: { ...a, off: pos, at: srv(), vol: n }, ...(keep ? {} : { videoVol: n }) } });
  };

  return (
    <>
      <div className="sec">Now playing</div>
      {has ? (
        <>
          <div style={{ background: '#1b2340', borderRadius: 16, padding: 14, marginBottom: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 10, wordBreak: 'break-word' }}>{a.name || 'Video'}</div>
            <div onClick={seek} style={{ height: 16, borderRadius: 99, background: '#0b1020', cursor: 'pointer', overflow: 'hidden' }}>
              <div style={{ width: a.dur ? `${Math.min(100, (pos / a.dur) * 100)}%` : '0%', height: '100%', background: 'linear-gradient(90deg,#f5c04a,#e8913a)' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, opacity: 0.8, marginTop: 6 }}>
              <span>{fmt(pos)}</span>
              <span>{a.dur ? fmt(a.dur) : '--:--'}</span>
            </div>
          </div>

          <div className="g4">
            <button className="b sq" onClick={() => jump(-10)}>−10s</button>
            <button className={`b sq ${playing ? 'on' : ''}`} onClick={toggle}>{playing ? 'Pause' : ended ? 'Replay' : 'Play'}</button>
            <button className="b sq" onClick={() => jump(10)}>+10s</button>
            <button className="b sq d" onClick={() => patch({ ui: { video: null } })}>Stop</button>
          </div>

          <div className="g1"><button className={`b s ${a.loop ? "on" : ""}`} onClick={() => upd({ loop: !a.loop })}>🔁 Loop: {a.loop ? "ON" : "off"}</button></div>
          <div className="sec">Volume {Math.round(vol * 100)}%</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            <button className="b sq" onClick={() => setVol(vol - 0.1)}>Vol −</button>
            <button className={`b sq ${vol === 0 ? 'on' : ''}`} onClick={() => setVol(vol === 0 ? saved || 1 : 0, vol !== 0)}>{vol === 0 ? 'Unmute' : 'Mute'}</button>
            <button className="b sq" onClick={() => setVol(vol + 0.1)}>Vol +</button>
          </div>
        </>
      ) : (
        <p className="note">Nothing playing. Tap a video below.</p>
      )}

      <div className="sec">Video list</div>
      {list.length === 0 && <p className="note">No video yet. Tap "+ Add video" below.</p>}
      <div className="g1">
        {list.map((it, i) => (
          <div key={i} style={{ display: "flex", gap: 6 }}><button style={{ flex: 1 }} className={`b s ${has && a.url === it.url ? 'on' : ''}`} onClick={() => start(it)}>
            {busy ? '…' : it.name}
          </button>
          <button style={{ flex: "0 0 64px" }} className={`b s ${has && a.url === it.url && a.loop ? "on" : ""}`} onClick={() => start(it, true)}>🔁</button>
          <button style={{ flex: "0 0 64px" }} className="b s" onClick={() => setEdit(i)}>✏️</button>
          </div>
        ))}
      </div>
      <div className="g1" style={{ marginTop: 10 }}>
        <button className="b s" onClick={() => setEdit(-1)}>+ Add video</button>
      </div>
      {edit !== null && (
        <MediaAddModal
          kind="video"
          init={edit >= 0 ? list[edit] : null}
          onSave={saveItem}
          onDelete={edit >= 0 ? () => delItem(edit) : undefined}
          onClose={() => setEdit(null)}
        />
      )}
    </>
  );
}
