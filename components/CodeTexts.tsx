'use client';
import { useEffect, useState } from 'react';

type V = { t: string; size: number; color: string };
type Part = { s: number; e: number; t: string; size: number; color: string; ok: boolean };

const RE = /[\u0980-\u09FF][\u0980-\u09FF\u200c\u200d A-Za-z0-9,.!?।:()\-]*/g;
const WRAP = /<span data-ct="1" style="font-size:([\d.]+)em;color:([^";]*)">$/;

function parts(code: string): Part[] {
  const out: Part[] = [];
  const re = new RegExp(RE.source, 'g');
  const bl: [number, number][] = [];
  const br = /<(script|style)[\s>][\s\S]*?<\/\1>/gi;
  let b: RegExpExecArray | null;
  while ((b = br.exec(code))) bl.push([b.index, b.index + b[0].length]);
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    const t = m[0].replace(/\s+$/, '');
    let s = m.index;
    let e = m.index + t.length;
    let size = 1;
    let color = '';
    const idx = m.index;
    const inBlock = bl.some(([x, y]) => idx >= x && idx < y);
    const inTag = code.lastIndexOf('<', idx) > code.lastIndexOf('>', idx);
    const ok = !inBlock && !inTag;
    if (ok) {
      const before = code.slice(Math.max(0, s - 120), s);
      const w = before.match(WRAP);
      if (w && code.startsWith('</span>', e)) {
        s = s - w[0].length;
        e = e + 7;
        size = parseFloat(w[1]) || 1;
        color = w[2] === 'inherit' ? '' : w[2];
      }
    }
    out.push({ s, e, t, size, color, ok });
  }
  return out;
}

function rebuild(base: string, vals: V[]) {
  const ps = parts(base);
  let r = '';
  let last = 0;
  ps.forEach((p, i) => {
    const v = vals[i] ?? { t: p.t, size: p.size, color: p.color };
    const plain = v.size === 1 && !v.color;
    const inner =
      p.ok && !plain
        ? `<span data-ct="1" style="font-size:${v.size}em;color:${v.color || 'inherit'}">${v.t}</span>`
        : v.t;
    r += base.slice(last, p.s) + inner;
    last = p.e;
  });
  return r + base.slice(last);
}

const clean = (s: string) => s.replace(/[<>"'`\\]/g, '');
const toVals = (code: string): V[] => parts(code).map((p) => ({ t: p.t, size: p.size, color: p.color }));

export default function CodeTexts({ code, onChange }: { code: string; onChange: (c: string) => void }) {
  const [base, setBase] = useState(code);
  const [vals, setVals] = useState<V[]>(() => toVals(code));

  useEffect(() => {
    if (code !== rebuild(base, vals)) {
      setBase(code);
      setVals(toVals(code));
    }
  }, [code]);

  if (vals.length === 0) return null;
  const ps = parts(base);

  const upd = (i: number, patch: Partial<V>) => {
    const nv = vals.map((x, k) => (k === i ? { ...x, ...patch } : x));
    setVals(nv);
    onChange(rebuild(base, nv));
  };

  return (
    <div className="fld">
      <span>Texts inside the code ({vals.length}). Change text, size and colour here</span>
      {vals.map((v, i) => (
        <div key={i} style={{ marginBottom: 14 }}>
          <input
            value={v.t}
            style={{ width: '100%', marginBottom: 6 }}
            onChange={(e) => upd(i, { t: clean(e.target.value) })}
          />
          {ps[i]?.ok ? (
            <div className="row" style={{ alignItems: 'center', marginBottom: 0 }}>
              <span className="sub" style={{ margin: 0, minWidth: 74 }}>Size {Math.round(v.size * 100)}%</span>
              <input
                type="range"
                min={50}
                max={250}
                step={5}
                value={Math.round(v.size * 100)}
                onChange={(e) => upd(i, { size: Number(e.target.value) / 100 })}
              />
              <input
                type="color"
                value={v.color || '#ffffff'}
                onChange={(e) => upd(i, { color: e.target.value })}
              />
              {(v.color || v.size !== 1) && (
                <button className="ghost" onClick={() => upd(i, { size: 1, color: '' })}>Reset</button>
              )}
            </div>
          ) : (
            <p className="sub" style={{ margin: 0 }}>Size and colour cannot be changed for this text (it is inside script or style).</p>
          )}
        </div>
      ))}
    </div>
  );
}
