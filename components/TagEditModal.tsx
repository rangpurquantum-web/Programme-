'use client';
import { useEffect, useState } from 'react';
import { parseFont } from '@/lib/gfont';
import { useUploadedFonts } from '@/lib/uploadedFonts';
import { listFonts, swapFont, stripFontLinks } from '@/lib/codeFonts';
import { GF } from '@/lib/fontList';
import { FIELDS, fillStyle, uses } from '@/lib/tagStyle';

const DEF: any = {
  name: '', sub: '', details: '', showDetails: true,
  size: 'l', pos: 'bottom', side: 'left', theme: 'gold',
  style: 'glass', anim: 'slide', blur: 22, glow: true,
  code: '', look: 'classic', font: 'default', fontUrl: '', c1: '#C58B18', c2: '#222222',
};

const TYPES: [string, string][] = [
  ['classic', 'Classic bar'],
  ['light', 'Swinging light'],
  ['icon', 'Icon + name'],
  ['words', 'Words'],
  ['event', 'Event (course)'],
  ['topic', 'Topic + speaker'],
  ['rings', 'Rings'],
  ['timer', 'Timer (countdown)'],
  ['code', 'Custom code'],
];

const typeOf = (p: any): string => (p.code ? 'code' : p.look && p.look !== 'code' ? p.look : 'classic');

const CSS = `
.tm-ov{position:fixed;inset:0;z-index:50;background:rgba(0,0,0,.7);display:flex;align-items:flex-end;justify-content:center}
.tm-card{width:100%;max-width:520px;max-height:92vh;overflow:auto;background:#141b34;color:#fff;border-radius:18px 18px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
.tm-card h3{margin:0 0 12px;font-size:18px}
.tm-card label{display:block;font-size:12px;color:#8b95b8;margin:10px 0 4px}
.tm-card input[type=text],.tm-card textarea,.tm-card select{width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid #2a3560;background:#0b1020;color:#fff;font:inherit;font-size:16px}
.tm-card textarea{min-height:90px}
.tm-card input[type=color]{width:46px;height:36px;padding:0;border:0;background:none}
.tm-row{display:flex;gap:8px;align-items:center;margin-top:8px}
.tm-row input[type=text]{flex:1}
.tm-btn{all:unset;box-sizing:border-box;cursor:pointer;padding:12px 16px;border-radius:12px;background:#1b2340;color:#fff;font-weight:600;font-size:15px;text-align:center;-webkit-tap-highlight-color:transparent}
.tm-btn.p{background:linear-gradient(135deg,#f5c04a,#e8913a);color:#111}
.tm-btn.d{background:#3a1620;color:#ff9aa8}
.tm-btn.sm{padding:8px 12px;font-size:14px}
.tm-btn.on{background:#2563eb}
.tm-act{display:flex;gap:8px;margin-top:16px}
.tm-act .tm-btn{flex:1}
.tm-note{font-size:13px;color:#f5c04a;margin:8px 0 0}
.tm-err{font-size:13px;color:#ff9aa8;margin:8px 0 0}
`;

export default function TagEditModal({
  init,
  live,
  lock,
  onSave,
  onDelete,
  onClose,
}: {
  init: any | null;
  live?: boolean;
  lock?: string;
  onSave: (cfg: any) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [f, setF] = useState<any>(() => ({ ...DEF, ...(init || {}), look: init ? (init.tpl ? 'tpl' : typeOf(init)) : lock || 'classic', code: stripFontLinks(String((init || {}).code || '')) }));
  const [err, setErr] = useState('');
  const set = (k: string, v: any) => setF((o: any) => ({ ...o, [k]: v }));

  const [styles, setStyles] = useState<any[]>([]);
  useEffect(() => {
    fetch('/api/tag-styles', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : [])).then(setStyles).catch(() => {});
  }, []);
  // a deleted style keeps working: the tag carries its own copy
  const tplCode: string = (styles.find((s) => s.id === f.tpl) || {}).code || f.tplCode || '';
  const upFonts = useUploadedFonts();
  const look = f.look;
  const isCode = look === 'code';
  const rows = String(f.details || '')
    .split('\n')
    .map((s: string) => ({ big: s.startsWith('*'), t: s.startsWith('*') ? s.slice(1) : s }));
  const setRows = (r: { big: boolean; t: string }[]) => set('details', r.map((x) => (x.big ? '*' : '') + x.t).join('\n'));

  function save() {
    const tsec = Math.max(0, Math.floor(Number(f.tm) || 0)) * 60 + Math.max(0, Math.floor(Number(f.ts) || 0));
    if (look === 'timer' && tsec <= 0) {
      setErr('সময় দিন (মিনিট বা সেকেন্ড)।');
      return;
    }
    let quiz: any = {};
    if (look === 'quiz') {
      const qt = f.qtype || 'choice';
      if (qt === 'choice') {
        const raw: string[] = [0, 1, 2, 3].map((i) => String((f.opts || [])[i] || '').trim());
        const sel = Number(f.ans) || 0;
        if (!raw[sel]) { setErr('সঠিক উত্তরের অপশনটা ফাঁকা।'); return; }
        const opts = raw.filter(Boolean);
        if (opts.length < 2) { setErr('কমপক্ষে ২টা অপশন দিন।'); return; }
        quiz = { qtype: qt, opts, ans: raw.slice(0, sel).filter(Boolean).length };
      } else if (qt === 'tf') {
        quiz = { qtype: qt, opts: [], ans: Number(f.ans) === 1 ? 1 : 0 };
      } else {
        const a = String(f.ans || '').trim();
        if (!a) { setErr('উত্তর লিখুন।'); return; }
        quiz = { qtype: qt, opts: [], ans: a };
      }
    }
    const name = String(f.name || '').trim();
    if (!name) {
      setErr('Name is required.');
      return;
    }
    const out = {
      ...f,
      name,
      sub: String(f.sub || '').trim(),
      details:
        look === 'words'
          ? String(f.details || '').split('\n').map((s: string) => s.trim()).filter((s: string) => s && s !== '*').join('\n')
          : String(f.details || '').trim(),
      code: isCode ? stripFontLinks(f.code || '') : '',
      ...(look === 'timer' ? { tsec } : {}),
      ...quiz,
    };
    onSave(look === 'tpl' ? { ...out, look: 'code', tplCode, code: stripFontLinks(fillStyle(tplCode, out)) } : { ...out, tpl: '', tplCode: '' });
  }

  const showSub = look === 'classic' || look === 'light' || look === 'event' || look === 'topic' || look === 'rings';
  const showDetails = look === 'classic' || look === 'event' || look === 'topic';
  const showC1 = look === 'words' || look === 'topic' || look === 'rings' || look === 'timer' || look === 'quiz';
  const showC2 = look === 'words' || look === 'event' || look === 'topic' || look === 'rings' || look === 'timer' || look === 'quiz';
  const phName = look === 'event' ? 'Course / event name' : look === 'topic' ? 'Topic (বিষয়)' : look === 'words' ? 'Heading' : look === 'timer' ? 'Headline (শিরোনাম)' : look === 'quiz' ? 'প্রশ্ন' : 'Name';
  const phSub = look === 'event' ? 'First info line (e.g. date)' : look === 'topic' ? 'Speaker (আলোচক)' : look === 'classic' ? 'Title or date' : 'Small text below';
  const phDet =
    look === 'event'
      ? 'More lines (each line separate)\nভেন্যু | আইডিইবি ভবন | কাকরাইল, ঢাকা'
      : look === 'topic'
      ? 'Line 1 = top label (default: আলোচনার বিষয়)\nLine 2 = speaker label (default: আলোচক)'
      : 'Details (each line separate)';

  return (
    <div className="tm-ov" onClick={onClose}>
      <style>{CSS}</style>
      <div className="tm-card" onClick={(e) => e.stopPropagation()}>
        <h3>{lock === 'quiz' ? (init ? 'প্রশ্ন বদলান' : 'নতুন প্রশ্ন') : init ? 'Edit tag' : 'New tag'}</h3>

        {!lock && (
          <>
            <label>Style</label>
            <select value={look === 'tpl' ? 'tpl:' + f.tpl : look} onChange={(e) => { const v = e.target.value; setF((o: any) => (v.startsWith('tpl:') ? { ...o, look: 'tpl', tpl: v.slice(4), tplCode: '' } : { ...o, look: v })); }}>
              {TYPES.map(([v, t]) => (
                <option key={v} value={v}>{t}</option>
              ))}
              {styles.map((s) => <option key={s.id} value={'tpl:' + s.id}>★ {s.name}</option>)}
              {look === 'tpl' && !styles.some((s) => s.id === f.tpl) && <option value={'tpl:' + f.tpl}>★ সেভ করা স্টাইল</option>}
            </select>
          </>
        )}

        <label>{isCode ? 'Name (shown on the button)' : phName}</label>
        <input type="text" value={f.name} onChange={(e) => set('name', e.target.value)} />

        {!isCode && showSub && (
          <>
            <label>{phSub}</label>
            <input type="text" value={f.sub} onChange={(e) => set('sub', e.target.value)} />
          </>
        )}

        {look === 'tpl' && (
          <>
            {FIELDS.filter(([k]) => uses(tplCode, k)).map(([k, t]) => (
              <div key={k}>
                <label>{t}</label>
                <textarea rows={2} value={f[k] || ''} onChange={(e) => set(k, e.target.value)} />
              </div>
            ))}
            {['c1', 'c2'].filter((k) => uses(tplCode, k)).map((k) => (
              <div key={k}>
                <label>রং {k === 'c1' ? '১' : '২'}</label>
                <input type="color" value={f[k]} onChange={(e) => set(k, e.target.value)} />
              </div>
            ))}
          </>
        )}
        {look === 'timer' && (
          <>
            <label>সময় (মিনিট : সেকেন্ড)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input type="number" min={0} placeholder="মিনিট" value={f.tm ?? ''} onChange={(e) => set('tm', e.target.value)} />
              <input type="number" min={0} max={59} placeholder="সেকেন্ড" value={f.ts ?? ''} onChange={(e) => set('ts', e.target.value)} />
            </div>
          </>
        )}
        {look === 'quiz' && (
          <>
            <label>প্রশ্নের ধরন</label>
            <select value={f.qtype || 'choice'} onChange={(e) => setF((o: any) => ({ ...o, qtype: e.target.value, ans: e.target.value === 'text' ? '' : 0 }))}>
              <option value="choice">মাল্টিপল চয়েস</option>
              <option value="tf">সত্য / মিথ্যা</option>
              <option value="text">লিখিত (এক কথায় উত্তর)</option>
            </select>
            {(f.qtype || 'choice') === 'choice' && (
              <>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i}>
                    <label>অপশন {['ক', 'খ', 'গ', 'ঘ'][i]}</label>
                    <input type="text" value={(f.opts || [])[i] || ''} onChange={(e) => { const o = [...(f.opts || [])]; while (o.length < 4) o.push(''); o[i] = e.target.value; set('opts', o); }} />
                  </div>
                ))}
                <label>সঠিক উত্তর</label>
                <select value={Number(f.ans) || 0} onChange={(e) => set('ans', Number(e.target.value))}>
                  {['ক', 'খ', 'গ', 'ঘ'].map((l, i) => <option key={i} value={i}>{l}</option>)}
                </select>
              </>
            )}
            {f.qtype === 'tf' && (
              <>
                <label>সঠিক উত্তর</label>
                <select value={Number(f.ans) === 1 ? 1 : 0} onChange={(e) => set('ans', Number(e.target.value))}>
                  <option value={0}>সত্য</option>
                  <option value={1}>মিথ্যা</option>
                </select>
              </>
            )}
            {f.qtype === 'text' && (
              <>
                <label>উত্তর</label>
                <input type="text" value={typeof f.ans === 'string' ? f.ans : ''} onChange={(e) => set('ans', e.target.value)} />
              </>
            )}
          </>
        )}
        {look === 'topic' && (
          <>
            <label>বক্তার পদবি ও প্রতিষ্ঠান</label>
            <textarea rows={2} value={f.post || ''} onChange={(e) => set('post', e.target.value)} placeholder={'ভাইস প্রিন্সিপাল\nইস্ট ওয়েস্ট ইন্টারন্যাশনাল স্কুল'} />
          </>
        )}
        {!isCode && showDetails && (
          <>
            <label>Details</label>
            <textarea rows={4} value={f.details} onChange={(e) => set('details', e.target.value)} placeholder={phDet} />
          </>
        )}

        {look === 'words' && (
          <>
            <label>Lines</label>
            {rows.map((r, i) => (
              <div className="tm-row" key={i}>
                <input
                  type="text"
                  value={r.t}
                  placeholder={`Line ${i + 1}`}
                  onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, t: e.target.value.replace(/\n/g, ' ') } : x)))}
                />
                <button className={`tm-btn sm${r.big ? ' on' : ''}`} onClick={() => setRows(rows.map((x, k) => (k === i ? { ...x, big: !x.big } : x)))}>Big</button>
                <button className="tm-btn sm" onClick={() => setRows(rows.filter((_, k) => k !== i))}>✕</button>
              </div>
            ))}
            <div className="tm-row">
              <button className="tm-btn sm" onClick={() => setRows([...rows, { big: false, t: '' }])}>+ Add line</button>
            </div>
          </>
        )}

        {isCode && (
          <>
            <label>Code</label>
            <textarea
              rows={10}
              value={f.code}
              onChange={(e) => set('code', stripFontLinks(e.target.value))}
              placeholder="<style>...</style><div>...</div>"
              style={{ font: '13px monospace' }}
            />
            {listFonts(f.code || '').map((fam) => (
              <div key={fam} style={{ marginTop: 8 }}>
                <span style={{ fontSize: 13, color: '#8b95b8' }}>ফন্ট: {fam}</span>
                <select value="" onChange={(e) => { const v = e.target.value; if (v) set('code', swapFont(f.code, fam, v.slice(3), v.startsWith('gf:'))); }}>
                  <option value="">বদলাতে বাছুন…</option>
                  {upFonts.length > 0 && (
                    <optgroup label="Uploaded fonts">
                      {upFonts.map((n) => <option key={n} value={'up:' + n}>{n}</option>)}
                    </optgroup>
                  )}
                  <optgroup label="Google fonts">
                    {GF.map((n) => <option key={n} value={'gf:' + n}>{n}</option>)}
                  </optgroup>
                </select>
              </div>
            ))}
          </>
        )}

        {!isCode && (showC1 || showC2) && (
          <div className="tm-row">
            {showC1 && (
              <>
                <span style={{ fontSize: 13, color: '#8b95b8' }}>{look === 'words' ? 'Heading' : 'Accent'}</span>
                <input type="color" value={f.c1} onChange={(e) => set('c1', e.target.value)} />
              </>
            )}
            {showC2 && (
              <>
                <span style={{ fontSize: 13, color: '#8b95b8' }}>Text</span>
                <input type="color" value={f.c2} onChange={(e) => set('c2', e.target.value)} />
              </>
            )}
          </div>
        )}

        {!isCode && look !== 'tpl' && (
          <>
            <label>Size</label>
            <select value={f.size} onChange={(e) => set('size', e.target.value)}>
              <option value="s">Small</option>
              <option value="m">Medium</option>
              <option value="l">Large</option>
              <option value="xl">Extra large</option>
            </select>

            <label>Font</label>
            <select value={f.font} onChange={(e) => set('font', e.target.value)}>
              <option value="default">Default</option>
              <option value="sutonny">SutonnyOMJ</option>
              <option value="google">Google font (link)</option>
              {upFonts.map((n) => (
                <option key={n} value={'up:' + n}>{n} (uploaded)</option>
              ))}
            </select>
            {f.font === 'google' && (
              <>
                <div className="tm-row">
                  <input type="text" value={f.fontUrl} onChange={(e) => set('fontUrl', e.target.value)} placeholder="Paste Google Fonts link or font name" />
                </div>
                {parseFont(f.fontUrl) ? <p className="tm-note" style={{ color: '#7ddc9a' }}>✓ {parseFont(f.fontUrl)?.family}</p> : null}
              </>
            )}
          </>
        )}

        {live && <p className="tm-note">This tag is on screen now. Saving will update it live.</p>}
        {err && <p className="tm-err">{err}</p>}

        <div className="tm-act">
          <button className="tm-btn" onClick={onClose}>Cancel</button>
          {onDelete && <button className="tm-btn d" onClick={onDelete}>Delete</button>}
          <button className="tm-btn p" onClick={save}>Save</button>
        </div>
      </div>
    </div>
  );
}
