'use client';
import { useState } from 'react';
import CameraPanel from '@/components/CameraPanel';

const CSS = `
.cpm-ov{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.7);align-items:flex-end;justify-content:center}
.cpm-card{width:100%;max-width:520px;max-height:92vh;overflow:auto;background:#141b34;color:#fff;border-radius:18px 18px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
.cpm-hd{display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:18px}
.cpm-hd b{flex:1}
.cpm-card .cpm-x{all:unset;box-sizing:border-box;cursor:pointer;width:40px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#1b2340;font-size:18px;-webkit-tap-highlight-color:transparent}
.cpm-card input{width:100%;min-width:0;flex:none;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #2a3560;background:#0b1020;color:#fff;font:inherit}
.cpm-card button{padding:12px 16px;border:0;border-radius:10px;background:#2563eb;color:#fff;font:inherit;font-weight:700;cursor:pointer}
.cpm-card button:disabled{opacity:.5}
.cpm-card button.ghost{background:#161d36;border:1px solid #232c4d;color:#e5e7eb}
.cpm-card .sub{color:#9ca3af;font-size:13px;margin:0}
/* minimized: a small floating preview, the controller underneath stays usable */
.cpm-ov.mini{background:transparent;pointer-events:none;align-items:flex-end;justify-content:flex-start}
.cpm-ov.mini .cpm-card{pointer-events:auto;position:fixed;left:8px;bottom:calc(72px + env(safe-area-inset-bottom,0px));width:172px;max-width:none;max-height:none;overflow:visible;padding:6px;border-radius:12px;box-shadow:0 6px 22px rgba(0,0,0,.6)}
.cpm-ov.mini .cpm-hd{margin-bottom:4px;font-size:12px;gap:4px}
.cpm-ov.mini .cpm-card .cpm-x{width:30px;height:30px;font-size:14px}
.cpm-ov.mini .cp > *:not(.vid){display:none}
.cpm-ov.mini .cp .vid{border-radius:8px}
.cpm-ov.mini .cp .bd,.cpm-ov.mini .cp .tm{font-size:10px;padding:2px 6px;top:4px}
.cpm-ov.mini .cp .bd{left:4px}
.cpm-ov.mini .cp .tm{right:4px}
`;

// Always mounted (only hidden when closed) so a running camera/live is not stopped when the popup is closed.
export default function CameraPopup({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mini, setMini] = useState(false);
  const close = () => {
    setMini(false);
    onClose();
  };
  return (
    <div className={`cpm-ov${mini ? ' mini' : ''}`} style={{ display: open ? 'flex' : 'none' }} onClick={close}>
      <style>{CSS}</style>
      <div className="cpm-card" onClick={(e) => e.stopPropagation()}>
        <div className="cpm-hd">
          <b>{mini ? '📷' : '📷 Camera'}</b>
          <button className="cpm-x" onClick={() => setMini(!mini)} aria-label={mini ? 'Expand' : 'Minimize'}>{mini ? '⤢' : '—'}</button>
          <button className="cpm-x" onClick={close} aria-label="Close">✕</button>
        </div>
        <CameraPanel />
      </div>
    </div>
  );
}
