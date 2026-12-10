'use client';
import CameraPanel from '@/components/CameraPanel';

const CSS = `
.cpm-ov{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.7);align-items:flex-end;justify-content:center}
.cpm-card{width:100%;max-width:520px;max-height:92vh;overflow:auto;background:#141b34;color:#fff;border-radius:18px 18px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
.cpm-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;font-size:18px}
.cpm-card .cpm-x{all:unset;box-sizing:border-box;cursor:pointer;width:40px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#1b2340;font-size:18px;-webkit-tap-highlight-color:transparent}
.cpm-card input{width:100%;min-width:0;flex:none;box-sizing:border-box;padding:12px;border-radius:10px;border:1px solid #2a3560;background:#0b1020;color:#fff;font:inherit}
.cpm-card button{padding:12px 16px;border:0;border-radius:10px;background:#2563eb;color:#fff;font:inherit;font-weight:700;cursor:pointer}
.cpm-card button:disabled{opacity:.5}
.cpm-card button.ghost{background:#161d36;border:1px solid #232c4d;color:#e5e7eb}
.cpm-card .sub{color:#9ca3af;font-size:13px;margin:0}
`;

// Always mounted (only hidden when closed) so a running camera/live is not stopped when the popup is closed.
export default function CameraPopup({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <div className="cpm-ov" style={{ display: open ? 'flex' : 'none' }} onClick={onClose}>
      <style>{CSS}</style>
      <div className="cpm-card" onClick={(e) => e.stopPropagation()}>
        <div className="cpm-hd">
          <b>📷 Camera</b>
          <button className="cpm-x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <CameraPanel />
      </div>
    </div>
  );
}
