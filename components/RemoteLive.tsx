'use client';
import { useEffect, useRef, useState } from 'react';

const W = 1280;
const H = 720;

const CSS = `
.rl-h{position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:45;width:54px;height:18px;border:0;border-radius:0 0 12px 12px;background:rgba(74,70,224,.85);color:#fff;font-size:12px;line-height:18px;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.rl-bd{position:fixed;inset:0;z-index:65;background:rgba(10,14,30,.5)}
.rl-sh{position:fixed;top:0;left:0;right:0;z-index:70;background:#0b1020;color:#fff;transform:translateY(-105%);transition:transform .25s ease;padding:env(safe-area-inset-top,0px) 12px 10px;box-sizing:border-box;box-shadow:0 8px 30px rgba(0,0,0,.4);border-radius:0 0 18px 18px}
.rl-sh.open{transform:none}
.rl-hd{display:flex;align-items:center;gap:8px;padding:10px 0 8px}
.rl-hd b{flex:1;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#8b95b8}
.rl-p{all:unset;box-sizing:border-box;padding:6px 14px;border-radius:99px;background:#1b2340;color:#fff;font-size:13px;font-weight:600;cursor:pointer}
.rl-p.on{background:linear-gradient(135deg,#f5c04a,#e8913a);color:#111}
.rl-fr{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:10px;overflow:hidden}
.rl-fr iframe{position:absolute;top:0;left:0;border:0;transform-origin:0 0;pointer-events:none}
.rl-t{text-align:center;font-size:11px;color:#6a73a0;margin-top:8px}
`;

export default function RemoteLive({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [snd, setSnd] = useState(true);
  const [scale, setScale] = useState(0.3);
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const openRef = useRef(false);
  openRef.current = open;

  const post = (on: boolean) => {
    try {
      frame.current?.contentWindow?.postMessage({ pfSound: on }, window.location.origin);
    } catch {}
  };

  // Pull down from the top of the page to open the live screen.
  useEffect(() => {
    const de = document.documentElement;
    const prev = de.style.overscrollBehaviorY;
    de.style.overscrollBehaviorY = 'contain';
    let y0 = 0;
    let x0 = 0;
    let arm = false;
    const ts = (e: TouchEvent) => {
      const t = e.touches[0];
      arm = !openRef.current && e.touches.length === 1 && window.scrollY <= 0 && t.clientY <= 220;
      y0 = t.clientY;
      x0 = t.clientX;
    };
    const te = (e: TouchEvent) => {
      if (!arm) return;
      arm = false;
      const t = e.changedTouches[0];
      const dy = t.clientY - y0;
      const dx = Math.abs(t.clientX - x0);
      if (dy > 70 && dx < dy * 0.7) {
        setSnd(true);
        setOpen(true);
      }
    };
    const tc = () => {
      arm = false;
    };
    window.addEventListener('touchstart', ts, { passive: true });
    window.addEventListener('touchend', te, { passive: true });
    window.addEventListener('touchcancel', tc, { passive: true });
    return () => {
      de.style.overscrollBehaviorY = prev;
      window.removeEventListener('touchstart', ts);
      window.removeEventListener('touchend', te);
      window.removeEventListener('touchcancel', tc);
    };
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / W);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  // Keep telling the live view that sound is on (it may finish loading later).
  useEffect(() => {
    if (!open) return;
    post(snd);
    const h = setInterval(() => post(snd), 1500);
    return () => clearInterval(h);
  }, [open, snd]);

  function close() {
    post(false);
    setOpen(false);
  }

  // Swipe up on the sheet to close it.
  const sy = useRef(0);

  return (
    <>
      <style>{CSS}</style>
      {!open && <button className="rl-h" onClick={() => { setSnd(true); setOpen(true); }} aria-label="Live screen">⌄</button>}
      {open && <div className="rl-bd" onClick={close} />}
      <div
        className={`rl-sh ${open ? 'open' : ''}`}
        onTouchStart={(e) => { sy.current = e.touches[0].clientY; }}
        onTouchEnd={(e) => { if (e.changedTouches[0].clientY - sy.current < -50) close(); }}
      >
        <div className="rl-hd">
          <b>Live screen</b>
          <button className={`rl-p ${snd ? 'on' : ''}`} onClick={() => setSnd((s) => !s)}>{snd ? '🔊 Sound on' : '🔇 Sound'}</button>
          <button className="rl-p" onClick={close} aria-label="Close">✕</button>
        </div>
        <div className="rl-fr" ref={box}>
          {open && (
            <iframe
              ref={frame}
              src={`/live/${id}?mon=1&pv=1`}
              title="Live screen"
              tabIndex={-1}
              allow="autoplay"
              onLoad={() => post(snd)}
              style={{ width: W, height: H, transform: `scale(${scale})` }}
            />
          )}
        </div>
        <div className="rl-t">উপরে টেনে বন্ধ করুন</div>
      </div>
    </>
  );
}
