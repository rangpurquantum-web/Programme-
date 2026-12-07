// @ts-nocheck
'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useLive } from '@/lib/sadakayon/live';
import { css } from '@/lib/sadakayon/style';

const fmt = (t: number) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;

export default function Controller() {
  const { key } = useParams();
  const { d, pos, send } = useLive(key as string, 1500);
  const [, tick] = useState(0);
  useEffect(() => {
    const i = setInterval(() => tick((x) => x + 1), 500);
    return () => clearInterval(i);
  }, []);

  if (!d) return <div style={{ padding: 20 }}>লোড হচ্ছে…</div>;
  if (d.role !== 'controller') return <div style={{ padding: 20 }}>এটা কন্ট্রোলার লিংক নয়।</div>;

  const st = d.state;
  const i = st.index;
  const s = d.sections[i];
  const p = pos();

  return (
    <div className="wrap">
      <style>{css}</style>
      <h2>{d.name}</h2>
      <div className="card cur">
        <div>
          এখন: <b>{s?.title}</b> ({i + 1}/{d.sections.length})
        </div>
        <div className="row">
          <button className="g" onClick={() => send({ action: 'prev' })}>⬅ আগের</button>
          <button onClick={() => send({ action: 'next' })}>পরের ➡</button>
        </div>
        {s?.audioUrl && (
          <div className="box">
            🎧 {fmt(p)}
            <div className="row">
              <button onClick={() => send({ action: st.playing ? 'pause' : 'play', pos: p })}>
                {st.playing ? '⏸ পজ' : '▶ প্লে'}
              </button>
              <button className="g" onClick={() => send({ action: 'seek', pos: Math.max(0, p - 10) })}>−১০s</button>
              <button className="g" onClick={() => send({ action: 'seek', pos: p + 10 })}>+১০s</button>
            </div>
          </div>
        )}
      </div>
      {d.sections.map((x, j) => (
        <div key={x.id} className={'card' + (j === i ? ' cur' : '')} onClick={() => send({ action: 'goto', index: j })}>
          {j + 1}. {x.title}
          {x.audioUrl ? ' 🎧' : ''}
        </div>
      ))}
    </div>
  );
}
