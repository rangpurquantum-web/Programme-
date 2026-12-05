'use client';
import { useEffect, useState } from 'react';

const RE = /[\u0980-\u09FF][\u0980-\u09FF\u200c\u200d A-Za-z0-9,.!?।:()\-]*/g;

function parts(code: string) {
  const out: { s: number; e: number; t: string }[] = [];
  const re = new RegExp(RE.source, 'g');
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    const t = m[0].replace(/\s+$/, '');
    out.push({ s: m.index, e: m.index + t.length, t });
  }
  return out;
}

function rebuild(base: string, vals: string[]) {
  const ps = parts(base);
  let r = '';
  let last = 0;
  ps.forEach((p, i) => {
    r += base.slice(last, p.s) + (vals[i] ?? p.t);
    last = p.e;
  });
  return r + base.slice(last);
}

const clean = (s: string) => s.replace(/[<>"'`\\]/g, '');

export default function CodeTexts({ code, onChange }: { code: string; onChange: (c: string) => void }) {
  const [base, setBase] = useState(code);
  const [vals, setVals] = useState<string[]>(() => parts(code).map((p) => p.t));

  useEffect(() => {
    if (code !== rebuild(base, vals)) {
      setBase(code);
      setVals(parts(code).map((p) => p.t));
    }
  }, [code]);

  if (vals.length === 0) return null;

  return (
    <div className="fld">
      <span>Texts inside the code ({vals.length}). Change them here, no need to touch the code</span>
      {vals.map((v, i) => (
        <input
          key={i}
          value={v}
          style={{ marginBottom: 8, width: '100%' }}
          onChange={(e) => {
            const nv = vals.slice();
            nv[i] = clean(e.target.value);
            setVals(nv);
            onChange(rebuild(base, nv));
          }}
        />
      ))}
    </div>
  );
}
