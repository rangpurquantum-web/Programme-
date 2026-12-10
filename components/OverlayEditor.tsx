'use client';
import { useEffect, useState } from 'react';

const CSS = `
.oe{background:#141b34;border-radius:14px;padding:12px;margin:8px 0}
.oe-l{font-size:12px;color:#8b95b8;margin-bottom:6px}
.oe textarea{width:100%;box-sizing:border-box;min-height:64px;padding:10px;border-radius:10px;border:1px solid #2a3560;background:#0b1020;color:#fff;font:inherit;font-size:16px}
.oe-row{display:flex;gap:8px;align-items:center;margin-top:8px}
.oe-b{all:unset;box-sizing:border-box;cursor:pointer;padding:10px 14px;border-radius:12px;background:#1b2340;color:#fff;font-weight:600;font-size:14px;text-align:center;-webkit-tap-highlight-color:transparent}
.oe-b.p{background:linear-gradient(135deg,#f5c04a,#e8913a);color:#111}
.oe-b[aria-disabled=true]{opacity:.35;pointer-events:none}
.oe-sp{flex:1;font-size:14px}
`;

export default function OverlayEditor({
  label,
  value,
  onSave,
  speed,
}: {
  label: string;
  value: any;
  onSave: (v: any) => void;
  speed?: boolean;
}) {
  const [t, setT] = useState<string>(value?.text || '');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) setT(value?.text || '');
  }, [value?.text, dirty]);

  const sp = typeof value?.speed === 'number' ? value.speed : 1;
  const base = () => ({ ...(value || {}), text: value?.text || '', on: !!value?.on });

  function saveText() {
    onSave({ ...base(), text: t.trim() });
    setDirty(false);
  }

  function setSp(n: number) {
    const v = Math.min(3, Math.max(0.25, Math.round(n * 100) / 100));
    onSave({ ...base(), speed: v });
  }

  return (
    <div className="oe">
      <style>{CSS}</style>
      <div className="oe-l">{label}</div>
      <textarea
        value={t}
        placeholder="Type text…"
        onChange={(e) => {
          setT(e.target.value);
          setDirty(true);
        }}
      />
      <div className="oe-row">
        <button className="oe-b p" aria-disabled={!dirty} onClick={saveText}>Save text</button>
      </div>
      {speed && (
        <div className="oe-row">
          <span className="oe-sp">Speed {sp.toFixed(2)}×</span>
          <button className="oe-b" onClick={() => setSp(sp - 0.25)}>Slower</button>
          <button className="oe-b" onClick={() => setSp(sp + 0.25)}>Faster</button>
        </div>
      )}
    </div>
  );
}
