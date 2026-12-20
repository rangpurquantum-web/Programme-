'use client';
import { parseFont } from '@/lib/gfont';
import { useUploadedFonts } from '@/lib/uploadedFonts';
import { stripFontLinks } from '@/lib/codeFonts';
import MoreForm from './MoreForm';
import { useEffect, useRef, useState } from 'react';

type Cfg = {
  name: string; sub: string; details: string; showDetails: boolean;
  size: string; pos: string; side: string; theme: string;
  style: string; anim: string; blur: number; glow: boolean;
  code: string; look: string; font: string; fontUrl: string; c1: string; c2: string;
};

const DEF: Cfg = {
  name: '', sub: '', details: '', showDetails: true,
  size: 'l', pos: 'bottom', side: 'left', theme: 'gold',
  style: 'glass', anim: 'slide', blur: 22, glow: true,
  code: '', look: 'classic', font: 'default', fontUrl: '', c1: '#C58B18', c2: '#222222',
};

const FORM_TYPES: [string, string][] = [
  ['classic', 'Classic bar'],
  ['light', 'Swinging light'],
  ['icon', 'Icon + name'],
  ['words', 'Words'],
  ['event', 'Event (course)'],
  ['topic', 'Topic + speaker'],
  ['rings', 'Rings'],
];
const LABEL: Record<string, string> = { classic: 'Classic bar', light: 'Swinging light', icon: 'Icon + name', words: 'Words', event: 'Event', topic: 'Topic', rings: 'Rings', code: 'Code' };
const typeOf = (p: any): string => (p.code ? 'code' : p.look && p.look !== 'code' ? p.look : 'classic');

export default function LowerThirdControl({ ui, save, codeOnly }: { ui: any; save: (patch: any) => any; mode?: string; codeOnly?: boolean }) {
  const l = ui?.lower;
  const all: Cfg[] = ui?.lowerList || [];

  const [sec, setSec] = useState<'form' | 'code'>(codeOnly ? 'code' : 'form');
  const [ff, setFf] = useState<Cfg>({ ...DEF });
  const [fc, setFc] = useState<Cfg>({ ...DEF, look: 'code' });
  const [secs, setSecs] = useState(0);
  const [ei, setEi] = useState<number | null>(null);
  const timer = useRef<any>(null);

  const isCode = sec === 'code';
  const f = isCode ? fc : ff;
  const set = (k: keyof Cfg, v: any) => (isCode ? setFc : setFf)((o) => ({ ...o, [k]: v }));
  useEffect(() => () => clearTimeout(timer.current), []);

  const clean = (c: Cfg): Cfg => ({
    ...c,
    name: c.name.trim(),
    sub: c.sub.trim(),
    details:
      c.look === 'words'
        ? c.details.split('\n').map((s) => s.trim()).filter((s) => s && s !== '*').join('\n')
        : c.details.trim(),
    code: c.look === 'code' ? stripFontLinks(c.code || '') : '',
  });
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
    if (ei !== null && all[ei]) {
      save({ ui: { lowerList: all.map((x, k) => (k === ei ? clean(f) : x)) } });
      setEi(null);
    } else {
      save({ ui: { lowerList: [...all, clean(f)] } });
    }
  }

  function delPre(i: number) {
    setEi(null);
    save({ ui: { lowerList: all.filter((_, k) => k !== i) } });
  }

  function edit(p: Cfg, i: number) {
    const t = typeOf(p);
    setEi(i);
    if (t === 'code') {
      setSec('code');
      setFc({ ...DEF, ...p, look: 'code' });
    } else {
      setSec('form');
      setFf({ ...DEF, ...p, look: t });
    }
  }

  const go = (s: 'form' | 'code') => {
    setSec(s);
    setEi(null);
  };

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

  const upFonts = useUploadedFonts();
  const fontSel = (
    <>
      {sel('font', 'Font', [['default', 'Default'], ['sutonny', 'SutonnyOMJ'], ['google', 'Google font (link)'], ...upFonts.map((n): [string, string] => ['up:' + n, n + ' (uploaded)'])])}
      {f.font === 'google' && (
        <>
          <div className="row">
            <input value={f.fontUrl} onChange={(e) => set('fontUrl', e.target.value)} placeholder="Paste Google Fonts link or font name" />
          </div>
          {parseFont(f.fontUrl) ? <p className="hint" style={{ margin: '-4px 0 10px' }}>✓ {parseFont(f.fontUrl)?.family}</p> : null}
        </>
      )}
    </>
  );
  const sizeSel = sel('size', 'Size', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['xl', 'Extra large']]);

  const rows = f.details.split('\n').map((s) => ({ big: s.startsWith('*'), t: s.startsWith('*') ? s.slice(1) : s }));
  const setRows = (r: { big: boolean; t: string }[]) => set('details', r.map((x) => (x.big ? '*' : '') + x.t).join('\n'));

  const shown = all.map((p, i) => ({ p, i })).filter(({ p }) => (isCode ? typeOf(p) === 'code' : typeOf(p) !== 'code'));

  return (
    <>
      {!codeOnly && (
        <div className="seg" style={{ marginBottom: 14 }}>
          <button className={`ghost ${!isCode ? 'on' : ''}`} onClick={() => go('form')}>Form</button>
          <button className={`ghost ${isCode ? 'on' : ''}`} onClick={() => go('code')}>Custom code</button>
        </div>
      )}

      {!isCode && (
        <>
          {sel('look', 'Style', FORM_TYPES)}

          {f.look === 'classic' && (
            <>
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
              {fontSel}
              <details className="help">
                <summary>More options</summary>
                <div className="row" style={{ marginTop: 10 }}>
                  <label className="sub"><input type="checkbox" checked={f.showDetails} onChange={(e) => set('showDetails', e.target.checked)} /> Show details</label>
                  <label className="sub"><input type="checkbox" checked={f.glow} onChange={(e) => set('glow', e.target.checked)} /> Glow shape</label>
                </div>
                {sizeSel}
                {sel('pos', 'Position', [['bottom', 'Bottom'], ['middle', 'Middle'], ['top', 'Top']])}
                {sel('side', 'Side', [['left', 'Left'], ['right', 'Right'], ['center', 'Center']])}
                {sel('theme', 'Color', [['gold', 'Gold'], ['green', 'Green'], ['blue', 'Blue'], ['red', 'Red'], ['white', 'White']])}
                {sel('style', 'Look', [['glass', 'Blur glass'], ['solid', 'Solid color']])}
                {sel('anim', 'Animation', [['slide', 'Slide'], ['fade', 'Fade'], ['zoom', 'Zoom']])}
                <div className="row">
                  <span className="sub">Blur {f.blur}</span>
                  <input type="range" min={0} max={40} value={f.blur} onChange={(e) => set('blur', Number(e.target.value))} />
                </div>
              </details>
            </>
          )}

          {f.look === 'light' && (
            <>
              <div className="row"><input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Name or program" /></div>
              <div className="row"><input value={f.sub} onChange={(e) => set('sub', e.target.value)} placeholder="Small text below (optional)" /></div>
              {fontSel}
            </>
          )}

          {f.look === 'icon' && (
            <>
              <div className="row"><input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Name" /></div>
              {fontSel}
            </>
          )}

          {(f.look === 'event' || f.look === 'topic' || f.look === 'rings') && <MoreForm f={f} set={set} sizeSel={sizeSel} fontSel={fontSel} />}
          {f.look === 'words' && (
            <>
              <div className="row"><input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Heading" /></div>
              {rows.map((r, i) => (
                <div className="row" key={i} style={{ alignItems: 'center', flexWrap: 'nowrap' }}>
                  <input
                    value={r.t}
                    placeholder={`Line ${i + 1}`}
                    onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, t: e.target.value.replace(/\n/g, ' ') } : x)))}
                  />
                  <button
                    className="ghost"
                    onClick={() => setRows(rows.map((x, k) => (k === i ? { ...x, big: !x.big } : x)))}
                    style={r.big ? { background: '#2563eb', borderColor: '#2563eb', color: '#fff' } : undefined}
                  >
                    Big
                  </button>
                  <button className="ghost" onClick={() => setRows(rows.filter((_, k) => k !== i))}>✕</button>
                </div>
              ))}
              <div className="row"><button className="ghost" onClick={() => setRows([...rows, { big: false, t: '' }])}>+ Add line</button></div>
              <div className="row" style={{ alignItems: 'center' }}>
                <span className="sub">Heading</span>
                <input type="color" value={f.c1} onChange={(e) => set('c1', e.target.value)} />
                <span className="sub">Text</span>
                <input type="color" value={f.c2} onChange={(e) => set('c2', e.target.value)} />
              </div>
              {sizeSel}
              {fontSel}
            </>
          )}
        </>
      )}

      {isCode && (
        <>
          <div className="row"><input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Name (shown on the button)" /></div>
          <div className="row">
            <textarea
              rows={10}
              value={f.code}
              onChange={(e) => set('code', stripFontLinks(e.target.value))}
              placeholder="<style>...</style><div>...</div>"
              style={{ width: '100%', padding: 8, font: '12px monospace', boxSizing: 'border-box' }}
            />
          </div>
        </>
      )}

      <div className="row" style={{ marginTop: 6 }}>
        <button onClick={() => show(f)}>Show</button>
        <button className="ghost" onClick={hide}>Hide</button>
        <button className="ghost" onClick={addPre}>{ei !== null ? 'Update tag' : 'Save to list'}</button>
        {l && l.on && <button className="ghost" onClick={update}>Update live</button>}
      </div>
      <div className="row">
        <span className="sub">Auto hide</span>
        <select value={secs} onChange={(e) => { const v = Number(e.target.value); setSecs(v); clearTimeout(timer.current); if (v > 0 && l?.on) timer.current = setTimeout(() => save({ ui: { lower: { ...l, on: false } } }), v * 1000); }}>
          <option value={0}>Manual</option>
          <option value={5}>5 sec</option>
          <option value={8}>8 sec</option>
          <option value={12}>12 sec</option>
          <option value={20}>20 sec</option>
        </select>
      </div>
      {l && l.on && <p className="sub">Showing: {l.name}</p>}

      <details className="help">
        <summary>Saved ({shown.length})</summary>
        {shown.map(({ p, i }) => (
          <div className="row" key={i} style={{ alignItems: 'center', marginTop: 10, marginBottom: 0 }}>
            <button style={{ flex: 1, textAlign: 'left' }} onClick={() => show({ ...DEF, ...p, look: typeOf(p) })}>
              {p.name}
              <span style={{ marginLeft: 8, fontSize: 11, opacity: 0.7 }}>{LABEL[typeOf(p)]}</span>
            </button>
            <button className="ghost" onClick={() => edit(p, i)}>Edit</button>
            <button className="ghost" onClick={() => delPre(i)}>✕</button>
          </div>
        ))}
      </details>
    </>
  );
}
