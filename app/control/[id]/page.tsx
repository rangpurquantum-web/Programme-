'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type P = {
  title: string;
  items: { title: string }[];
  currentIndex: number;
  isLive: boolean;
  ui?: {
    cam?: number;
    blackout?: boolean;
    banner?: { text: string; on: boolean };
    ticker?: { text: string; on: boolean };
    lower?: any;
    lowerList?: any[];
  };
};

const CSS = `
.ctl{min-height:100vh;background:#0b1020;color:#fff;padding:14px 14px 48px;font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif}
.ctl h1{font-size:18px;margin:0 0 4px}
.ctl h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#8b95b8;margin:22px 0 8px}
.ctl .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ctl .g3{grid-template-columns:1fr 1fr 1fr}
.ctl .b{all:unset;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;min-height:64px;padding:10px 12px;border-radius:14px;background:#1b2340;color:#fff;font-size:17px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;word-break:break-word}
.ctl .b:active{transform:scale(.97)}
.ctl .b.on{background:linear-gradient(135deg,#f5c04a,#e8913a);color:#111}
.ctl .b.d{background:#3a1620;color:#ff9aa8}
.ctl .b.w{grid-column:1/-1}
.ctl .b.s{min-height:52px;font-size:15px}
.ctl .b[disabled]{opacity:.35;pointer-events:none}
.ctl .sm{font-size:13px;font-weight:400;opacity:.8;margin-top:2px}
.ctl .pill{display:inline-block;padding:3px 10px;border-radius:99px;font-size:12px;font-weight:700;background:#333;margin-left:8px;vertical-align:middle}
.ctl .pill.live{background:#d22}
.ctl .note{color:#8b95b8;font-size:14px;margin:6px 0}
.ctl .err{color:#ff9aa8;font-size:14px}
`;

function B(props: {
  on?: boolean;
  danger?: boolean;
  wide?: boolean;
  small?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const cls = ['b', props.on ? 'on' : '', props.danger ? 'd' : '', props.wide ? 'w' : '', props.small ? 's' : '']
    .filter(Boolean)
    .join(' ');
  return (
    <button className={cls} disabled={props.disabled} onClick={props.onClick}>
      {props.children}
    </button>
  );
}

export default function Control({ params }: { params: { id: string } }) {
  const [p, setP] = useState<P | null>(null);
  const [err, setErr] = useState('');
  const [auto, setAuto] = useState(8);
  const timer = useRef<any>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/programs/${params.id}`, { cache: 'no-store' });
      if (r.ok) setP(await r.json());
    } catch {}
  }, [params.id]);

  useEffect(() => {
    load();
    const h = setInterval(load, 1500);
    return () => {
      clearInterval(h);
      clearTimeout(timer.current);
    };
  }, [load]);

  async function patch(body: any) {
    try {
      const r = await fetch(`/api/programs/${params.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (r.ok) {
        setP(await r.json());
        setErr('');
      } else {
        setErr('Could not save. Try again.');
      }
    } catch {
      setErr('No connection.');
    }
  }

  if (!p) {
    return (
      <main className="ctl">
        <style>{CSS}</style>
        <p className="note">Loading…</p>
      </main>
    );
  }

  const ui = p.ui || {};
  const items = p.items || [];
  const idx = p.currentIndex || 0;
  const last = items.length - 1;
  const lower = ui.lower;
  const list = ui.lowerList || [];

  const activeTag = list.findIndex(
    (x: any) =>
      lower &&
      lower.on &&
      lower.name === x.name &&
      (lower.sub || '') === (x.sub || '') &&
      (lower.details || '') === (x.details || '')
  );

  function tapTag(i: number) {
    clearTimeout(timer.current);
    const x = list[i];
    if (activeTag === i) {
      patch({ ui: { lower: { ...lower, on: false } } });
      return;
    }
    const n = Date.now();
    patch({ ui: { lower: { ...x, on: true, n } } });
    if (auto > 0) {
      timer.current = setTimeout(() => patch({ ui: { lower: { ...x, on: false, n } } }), auto * 1000);
    }
  }

  function hideTag() {
    clearTimeout(timer.current);
    if (lower) patch({ ui: { lower: { ...lower, on: false } } });
  }

  function hideAll() {
    clearTimeout(timer.current);
    const u: any = {};
    if (ui.lower) u.lower = { ...ui.lower, on: false };
    if (ui.banner) u.banner = { ...ui.banner, on: false };
    if (ui.ticker) u.ticker = { ...ui.ticker, on: false };
    patch({ ui: u });
  }

  const cycleAuto = () => setAuto((a) => (a === 0 ? 8 : a === 8 ? 15 : 0));

  return (
    <main className="ctl">
      <style>{CSS}</style>

      <h1>
        {p.title}
        <span className={`pill${p.isLive ? ' live' : ''}`}>{p.isLive ? 'LIVE' : 'OFFLINE'}</span>
      </h1>
      {err && <p className="err">{err}</p>}

      <h2>Broadcast</h2>
      <div className="grid">
        <B wide on={p.isLive} onClick={() => patch({ isLive: !p.isLive })}>
          {p.isLive ? 'Stop live' : 'Go live'}
        </B>
      </div>

      <h2>Name tags</h2>
      {list.length === 0 && (
        <p className="note">No saved names yet. In the operator page, open the Live tab, fill the Name tag box and tap Save to list.</p>
      )}
      <div className="grid">
        {list.map((x: any, i: number) => (
          <B key={i} on={activeTag === i} onClick={() => tapTag(i)}>
            {x.name}
            {x.sub ? <span className="sm">{x.sub}</span> : null}
          </B>
        ))}
      </div>
      <div className="grid" style={{ marginTop: 10 }}>
        <B small danger disabled={!(lower && lower.on)} onClick={hideTag}>Hide tag</B>
        <B small onClick={cycleAuto}>Auto hide: {auto ? `${auto}s` : 'off'}</B>
      </div>

      <h2>Camera</h2>
      <div className="grid g3">
        {[1, 2, 3].map((n) => (
          <B key={n} on={ui.cam === n} onClick={() => patch({ ui: { cam: n } })}>Cam {n}</B>
        ))}
      </div>
      <div className="grid" style={{ marginTop: 10 }}>
        <B small disabled={!ui.cam} onClick={() => patch({ ui: { cam: 0 } })}>Camera off</B>
      </div>

      <h2>Screen</h2>
      <div className="grid">
        <B wide danger={!!ui.blackout} on={!!ui.blackout} onClick={() => patch({ ui: { blackout: !ui.blackout } })}>
          {ui.blackout ? 'Blackout is ON' : 'Blackout'}
        </B>
        <B disabled={idx <= 0} onClick={() => patch({ currentIndex: idx - 1, ui: { cam: 0 } })}>◂ Previous</B>
        <B disabled={idx >= last} onClick={() => patch({ currentIndex: idx + 1, ui: { cam: 0 } })}>Next ▸</B>
      </div>

      <h2>Overlays</h2>
      <div className="grid">
        <B
          on={!!ui.banner?.on}
          disabled={!ui.banner?.text}
          onClick={() => patch({ ui: { banner: { text: ui.banner?.text || '', on: !ui.banner?.on } } })}
        >
          Banner {ui.banner?.on ? 'ON' : 'off'}
          {ui.banner?.text ? <span className="sm">{ui.banner.text}</span> : null}
        </B>
        <B
          on={!!ui.ticker?.on}
          disabled={!ui.ticker?.text}
          onClick={() => patch({ ui: { ticker: { text: ui.ticker?.text || '', on: !ui.ticker?.on } } })}
        >
          Scrolling text {ui.ticker?.on ? 'ON' : 'off'}
          {ui.ticker?.text ? <span className="sm">{ui.ticker.text}</span> : null}
        </B>
        <B wide danger onClick={hideAll}>Hide all overlays</B>
      </div>

      <h2>Slides</h2>
      <div className="grid">
        {items.map((it, i) => (
          <B key={i} small on={i === idx} onClick={() => patch({ currentIndex: i, ui: { cam: 0 } })}>
            {i + 1}. {it.title}
          </B>
        ))}
      </div>
    </main>
  );
}
