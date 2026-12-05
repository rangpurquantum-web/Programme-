'use client';
import CodeTexts from './CodeTexts';
import { useEffect, useRef, useState } from 'react';

type Cfg = {
  name: string; sub: string; details: string; showDetails: boolean;
  size: string; pos: string; side: string; theme: string;
  style: string; anim: string; blur: number; glow: boolean; code: string;
};

const DEF: Cfg = {
  name: '', sub: '', details: '', showDetails: true,
  size: 'l', pos: 'bottom', side: 'left', theme: 'gold',
  style: 'glass', anim: 'slide', blur: 22, glow: true, code: '',
};

export default function LowerThirdControl({ ui, save }: { ui: any; save: (patch: any) => any }) {
  const l = ui?.lower;
  const list: Cfg[] = ui?.lowerList || [];

  const [f, setF] = useState<Cfg>(() => {
    const o: any = { ...DEF };
    if (l) (Object.keys(DEF) as (keyof Cfg)[]).forEach((k) => { if (l[k] !== undefined) o[k] = l[k]; });
    return o;
  });
  const [secs, setSecs] = useState(8);
  const timer = useRef<any>(null);
  const [ei, setEi] = useState<number | null>(null);

  const set = (k: keyof Cfg, v: any) => setF((o) => ({ ...o, [k]: v }));
  useEffect(() => () => clearTimeout(timer.current), []);

  const clean = (c: Cfg): Cfg => ({ ...c, name: c.name.trim(), sub: c.sub.trim(), details: c.details.trim() });
  const push = (c: Cfg, on: boolean, n: number) => save({ ui: { lower: { ...clean(c), on, n } } });

  function show(c: Cfg) {
    if (!c.name.trim()) return;
    clearTimeout(timer.current);
    const n = Date.now();
    push(c, true, n);
    if (secs > 0) timer.current = setTimeout(() => push(c, false, n), secs * 1000);
  }

  function hide() {
    clearTimeout(timer.current);
    if (l) save({ ui: { lower: { ...l, on: false } } });
  }

  function update() {
    if (l && l.on) push(f, true, l.n);
  }

  function addPre() {
    if (!f.name.trim()) return;
    if (ei !== null && list[ei]) { save({ ui: { lowerList: list.map((x, k) => (k === ei ? clean(f) : x)) } }); setEi(null); } else { save({ ui: { lowerList: [...list, clean(f)] } }); }
  }

  function delPre(i: number) {
    setEi(null);
    save({ ui: { lowerList: list.filter((_, k) => k !== i) } });
  }

  const sel = (k: keyof Cfg, label: string, opts: [string, string][]) => (
    <div className="row">
      <span className="sub">{label}</span>
      <select value={String(f[k])} onChange={(e) => set(k, e.target.value)}>
        {opts.map(([v, t]) => (
          <option key={v} value={v}>{t}</option>
        ))}
      </select>
    </div>
  );

  return (
    <>
      <h2>Name tag</h2>
      <p className="sub">Name, title and details appear over the live screen.</p>

      <div className="row"><input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Name or program" /></div>
      <div className="row"><input value={f.sub} onChange={(e) => set('sub', e.target.value)} placeholder="Title or date" /></div>
      <div className="row">
        <textarea
          rows={3}
          value={f.details}
          onChange={(e) => set('details', e.target.value)}
          placeholder="Details (each line separate)"
          style={{ width: '100%', padding: 8, font: 'inherit', boxSizing: 'border-box' }}
        />
      </div>

      <div className="row">
        <label className="sub"><input type="checkbox" checked={f.showDetails} onChange={(e) => set('showDetails', e.target.checked)} /> Show details</label>
        <label className="sub"><input type="checkbox" checked={f.glow} onChange={(e) => set('glow', e.target.checked)} /> Glow shape</label>
      </div>

      {sel('size', 'Size', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['xl', 'Extra large']])}
      {sel('pos', 'Position', [['bottom', 'Bottom'], ['middle', 'Middle'], ['top', 'Top']])}
      {sel('side', 'Side', [['left', 'Left'], ['right', 'Right'], ['center', 'Center']])}
      {sel('theme', 'Color', [['gold', 'Gold'], ['green', 'Green'], ['blue', 'Blue'], ['red', 'Red'], ['white', 'White']])}
      {sel('style', 'Style', [['glass', 'Blur glass'], ['solid', 'Solid color']])}
      {sel('anim', 'Animation', [['slide', 'Slide'], ['fade', 'Fade'], ['zoom', 'Zoom']])}
      <label className="fld"><span>Custom code (optional). If filled, it replaces the design above</span><textarea rows={5} value={f.code} onChange={(e) => set('code', e.target.value)} placeholder="<style>...</style><div>...</div>" style={{ width: '100%', padding: 8, font: '12px monospace', boxSizing: 'border-box' }} /></label>
      <CodeTexts code={f.code} onChange={(c) => set('code', c)} />

      <div className="row">
        <span className="sub">Blur {f.blur}</span>
        <input type="range" min={0} max={40} value={f.blur} onChange={(e) => set('blur', Number(e.target.value))} />
      </div>

      <div className="row">
        <span className="sub">Auto hide</span>
        <select value={secs} onChange={(e) => setSecs(Number(e.target.value))}>
          <option value={0}>Manual</option>
          <option value={5}>5 sec</option>
          <option value={8}>8 sec</option>
          <option value={12}>12 sec</option>
          <option value={20}>20 sec</option>
        </select>
      </div>

      <div className="row">
        <button onClick={() => show(f)}>Show</button>
        <button className="ghost" onClick={update}>Update live</button>
        <button className="ghost" onClick={hide}>Hide</button>
        <button className="ghost" onClick={addPre}>{ei !== null ? "Update tag" : "Save to list"}</button>
      </div>

      {l && l.on && <p className="sub">Showing: {l.name}</p>}

      {list.map((p, i) => (
        <div className="row" key={i}>
          <button onClick={() => show({ ...DEF, ...p })}>{p.name}</button>
          <button className="ghost" onClick={() => { setF({ ...DEF, ...p }); setEi(i); }}>Edit</button>
          <button className="ghost" onClick={() => delPre(i)}>✕</button>
        </div>
      ))}
    </>
  );
}
