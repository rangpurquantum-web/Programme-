'use client';
import { useState } from 'react';

const fmt = (x: number) => {
  const s = Math.max(0, Math.floor(x));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const CSS = `
.rp-fab{position:fixed;right:0;top:44%;z-index:40;width:46px;height:46px;border-radius:23px 0 0 23px;border:0;background:#4a46e0;color:#fff;font-size:21px;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:-2px 3px 12px rgba(74,70,224,.4);-webkit-tap-highlight-color:transparent}
.rp-fab.play{animation:rpp 1.6s ease-in-out infinite}
@keyframes rpp{0%,100%{box-shadow:-2px 3px 12px rgba(74,70,224,.4)}50%{box-shadow:-2px 3px 18px rgba(224,52,74,.7)}}
.rp-pan{position:fixed;top:0;right:0;bottom:0;width:min(86vw,340px);z-index:60;background:#fff;box-shadow:-8px 0 30px rgba(20,24,50,.25);transform:translateX(105%);transition:transform .25s ease;padding:16px 18px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px;font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif;color:#1c2140}
.rp-pan.open{transform:none}
.rp-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}
.rp-hd b{font-size:15px;word-break:break-word}
.rp-x{all:unset;box-sizing:border-box;flex:none;width:34px;height:34px;border-radius:50%;background:#e8eefc;color:#4a46e0;font-size:18px;display:flex;align-items:center;justify-content:center;cursor:pointer}
.rp-bar{height:8px;border-radius:4px;background:#dfe6fb;overflow:hidden}
.rp-bar i{display:block;height:100%;background:#4a46e0}
.rp-t{font-size:13px;color:#6a73a0;text-align:center}
.rp-row{display:flex;align-items:center;justify-content:center;gap:12px}
.rp-b{all:unset;box-sizing:border-box;width:50px;height:50px;border-radius:50%;background:#4a46e0;display:flex;align-items:center;justify-content:center;cursor:pointer}
.rp-b.s{width:46px;background:none;color:#8b95b8;font-size:14px;font-weight:600}
.rp-stop{all:unset;box-sizing:border-box;text-align:center;padding:10px;border-radius:12px;background:#fde8eb;color:#e0344a;font-weight:600;font-size:14px;cursor:pointer}
.rp-vol{width:100%;accent-color:#4a46e0}
.rp-vl{font-size:13px;color:#4a5280;display:flex;align-items:center;justify-content:space-between}
.rp-m{all:unset;font-size:22px;cursor:pointer;padding:2px 6px}
`;

export default function RemotePlayer({
  M,
  mk,
  pos,
  vol,
  muted,
  onMute,
  playing,
  onToggle,
  onJump,
  onStop,
  onVol,
  onVolEnd,
}: {
  M: any;
  mk: 'audio' | 'video' | null;
  pos: number;
  vol: number;
  muted: boolean;
  onMute: () => void;
  playing: boolean;
  onToggle: () => void;
  onJump: (d: number) => void;
  onStop: () => void;
  onVol: (v: number) => void;
  onVolEnd: () => void;
}) {
  const [open, setOpen] = useState(false);
  if (!M) return null;
  const pct = M.dur ? Math.min(100, (pos / M.dur) * 100) : 0;
  const icon = mk === 'video' ? '🎬' : '🎵';
  return (
    <>
      <style>{CSS}</style>
      {!open && (
        <button className={`rp-fab ${M.playing ? 'play' : ''}`} onClick={() => setOpen(true)} aria-label="Player">
          {icon}
        </button>
      )}
      <div className={`rp-pan ${open ? 'open' : ''}`}>
        <div className="rp-hd">
          <b>{icon} {M.name || ''}</b>
          <button className="rp-x" onClick={() => setOpen(false)} aria-label="Close">✕</button>
        </div>
        <div className="rp-bar"><i style={{ width: `${pct}%` }} /></div>
        <div className="rp-t">{fmt(pos)}{M.dur ? ' / ' + fmt(M.dur) : ''}</div>
        <div className="rp-row">
          <button className="rp-b s" onClick={() => onJump(-10)}>−10s</button>
          <button className="rp-b" onClick={onToggle} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M8 5v14l11-7z" /></svg>
            )}
          </button>
          <button className="rp-b s" onClick={() => onJump(10)}>+10s</button>
        </div>
        <div>
          <div className="rp-vl"><button className="rp-m" onClick={onMute} aria-label="Mute">{muted ? '🔇' : '🔊'}</button><span>Volume {vol}</span></div>
          <input className="rp-vol" type="range" min={0} max={100} value={vol} onChange={(e) => onVol(Number(e.target.value) / 100)} onPointerUp={onVolEnd} onKeyUp={onVolEnd} aria-label="Volume" />
        </div>
        <button className="rp-stop" onClick={() => { onStop(); setOpen(false); }}>■ বন্ধ করো</button>
      </div>
    </>
  );
}
