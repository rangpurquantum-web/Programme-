'use client';

const POS: [string, string][] = [['tl', '↖'], ['tr', '↗'], ['c', '◉'], ['bl', '↙'], ['br', '↘']];
const SZ: [string, string][] = [['s', 'S'], ['m', 'M'], ['l', 'L']];

export default function ControlBubble({ ui, patch }: { ui: any; patch: (b: any) => any }) {
  const b = ui?.bubble || {};
  const on = !!b.on && !!b.cam;
  const pos = b.pos || 'br';
  const size = b.size || 'm';

  const set = (p: any) =>
    patch({ ui: { bubble: { cam: b.cam || 0, on: !!b.on, pos, size, ...p } } });

  return (
    <>
      <div className="sec">Camera circle</div>
      <div className="g4">
        <button className={`b sq ${!on ? 'on' : ''}`} onClick={() => set({ on: false })}>Off</button>
        {[1, 2, 3].map((n) => (
          <button key={n} className={`b sq ${on && b.cam === n ? 'on' : ''}`} onClick={() => set({ cam: n, on: true })}>
            Cam {n}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 8, marginTop: 8 }}>
        {POS.map(([k, ic]) => (
          <button key={k} className={`b s ${pos === k ? 'on' : ''}`} onClick={() => set({ pos: k })}>{ic}</button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginTop: 8 }}>
        {SZ.map(([k, lb]) => (
          <button key={k} className={`b s ${size === k ? 'on' : ''}`} onClick={() => set({ size: k })}>{lb}</button>
        ))}
      </div>
    </>
  );
}
