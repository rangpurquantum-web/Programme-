'use client';
import { useState } from 'react';
import TagEditModal from '@/components/TagEditModal';

const KIND: Record<string, string> = { choice: 'চয়েস', tf: 'সত্য/মিথ্যা', text: 'লিখিত' };

// The Quiz tab: all questions in one list. One big button walks through them:
// show the question -> show the answer -> next question.
export default function QuizTab({ ui, patch, before }: { ui: any; patch: (b: any) => any; before: () => void }) {
  const list: any[] = ui?.quizList || [];
  const lower = ui?.lower;
  const [edit, setEdit] = useState<number | null>(null); // null = closed, -1 = new
  const [editR, setEditR] = useState('');
  const [last, setLast] = useState(-1);
  const save = (next: any[]) => patch({ ui: { quizList: next } });
  const cur = lower?.on && lower.look === 'quiz' && lower.cid ? list.findIndex((q) => q.cid === lower.cid) : -1;
  const reveal = cur >= 0 && !!lower?.reveal;

  const show = (i: number) => {
    if (!list[i]) return;
    before();
    setLast(i);
    patch({ ui: { lower: { ...list[i], look: 'quiz', on: true, n: Date.now() } } });
  };
  const hide = () => patch({ ui: { lower: { ...lower, on: false } } });
  const showAnswer = () => patch({ ui: { lower: { ...lower, reveal: true } } });
  const step = () => {
    if (!list.length) return;
    if (cur < 0) return show(Math.max(0, last));
    if (!reveal) return showAnswer();
    if (cur < list.length - 1) return show(cur + 1);
    hide();
    setLast(-1);
  };
  const tapRow = (i: number) => {
    if (cur !== i) return show(i);
    if (!reveal) return showAnswer();
    hide();
  };
  const move = (i: number, d: number) => {
    const n = list.slice();
    const j = i + d;
    if (j < 0 || j >= n.length) return;
    [n[i], n[j]] = [n[j], n[i]];
    save(n);
  };

  const label = !list.length
    ? 'প্রশ্ন যোগ করুন'
    : cur < 0
    ? `▶ প্রশ্ন ${Math.max(0, last) + 1} দেখান`
    : !reveal
    ? '✔ উত্তর দেখান'
    : cur < list.length - 1
    ? `▶ পরের প্রশ্ন (${cur + 2})`
    : '⏹ শেষ, বন্ধ করুন';

  // rounds: all questions of a round appear together, then all answers together
  const rounds: { id: string; name: string }[] = ui?.quizRounds || [];
  const addRound = () => patch({ ui: { quizRounds: [...rounds, { id: 'r' + Date.now(), name: `রাউন্ড ${(rounds.length + 1).toLocaleString('bn-BD')}` }] } });
  const playRound = (r: { id: string; name: string }) => {
    const mine = list.filter((x) => x.round === r.id);
    if (!mine.length) return;
    if (lower?.on && lower.roundId === r.id) {
      if (!lower.reveal) patch({ ui: { lower: { ...lower, reveal: true } } });
      else hide();
      return;
    }
    before();
    patch({ ui: { lower: { roundId: r.id, name: r.name, look: 'quizset', items: mine, zoom: (r as any).zoom || 1, on: true, n: Date.now() } } });
  };

  const small = { border: 0, background: 'none', color: '#8b95b8', fontSize: 16, padding: '6px 8px', cursor: 'pointer' } as const;

  return (
    <>
      <div className="sec">কুইজ রাউন্ড</div>
      {rounds.map((r) => {
        const count = list.filter((x) => x.round === r.id).length;
        const on = lower?.on && lower.roundId === r.id;
        const open = editR === r.id;
        const update = (p: any) => patch({ ui: { quizRounds: rounds.map((x) => (x.id === r.id ? { ...x, ...p } : x)), ...(on && p.zoom ? { lower: { ...lower, ...p } } : {}) } });
        return (
          <div key={r.id} style={{ marginBottom: 8 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className={`b ${on ? 'on' : ''}`} style={{ flex: 1, minWidth: 0 }} disabled={!count} onClick={() => playRound(r)}>
                {r.name} ({count.toLocaleString('bn-BD')}) {!on ? '▶' : !lower.reveal ? '· সব উত্তর ✔' : '· বন্ধ ⏹'}
              </button>
              <button style={small} onClick={() => setEditR(open ? '' : r.id)}>{open ? '✓' : '✎'}</button>
            </div>
            {open && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                <input autoFocus defaultValue={r.name} onBlur={(e) => e.target.value.trim() && e.target.value !== r.name && update({ name: e.target.value.trim() })} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} style={{ flex: 1, minWidth: 0 }} />
                <button style={small} onClick={() => { patch({ ui: { quizRounds: rounds.filter((x) => x.id !== r.id) } }); setEditR(''); }}>মুছুন</button>
                <label style={{ width: '100%', display: 'flex', gap: 8, fontSize: 12 }}>
                  সাইজ
                  <input type="range" min={0.5} max={1.8} step={0.05} style={{ flex: 1 }} defaultValue={(r as any).zoom || 1} onChange={(e) => update({ zoom: Number(e.target.value) })} />
                </label>
              </div>
            )}
          </div>
        );
      })}
      <button className="b s" style={{ width: '100%', marginBottom: 12 }} onClick={addRound}>+ নতুন রাউন্ড</button>

      <div className="sec">Quiz ({list.length})</div>
      <button className={`b ${cur >= 0 ? 'on' : ''}`} style={{ width: '100%', minHeight: 64, fontSize: 18, marginBottom: 8 }} disabled={!list.length} onClick={step}>
        {label}
      </button>
      <div className="g2" style={{ marginBottom: 10 }}>
        <button className="b s" disabled={cur < 1} onClick={() => show(cur - 1)}>◀ আগের প্রশ্ন</button>
        <button className="b s" disabled={cur < 0} onClick={hide}>স্ক্রিন থেকে সরান</button>
      </div>

      {list.map((q, i) => (
        <div key={q.cid || i} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '6px 0', borderBottom: '1px solid #2a3560', background: cur === i ? 'rgba(245,192,74,.15)' : 'none' }}>
          <button className="b s" style={{ flex: 1, textAlign: 'left', justifyContent: 'flex-start' }} onClick={() => tapRow(i)}>
            {i + 1}. {q.name}
            <span style={{ opacity: 0.6, fontSize: 12, marginLeft: 8 }}>{KIND[q.qtype || 'choice']}</span>
            {cur === i ? <span style={{ marginLeft: 8, color: '#f5c04a' }}>{reveal ? '✓ উত্তর' : '● প্রশ্ন'}</span> : null}
          </button>
          <select value={rounds.some((r) => r.id === q.round) ? q.round : ''} onChange={(e) => save(list.map((x, k) => (k === i ? { ...x, round: e.target.value } : x)))} style={{ maxWidth: 90 }}>
            <option value="">রাউন্ড নেই</option>
            {rounds.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <button style={small} onClick={() => move(i, -1)}>▲</button>
          <button style={small} onClick={() => move(i, 1)}>▼</button>
          <button style={small} onClick={() => setEdit(i)}>✏️</button>
        </div>
      ))}
      <div className="g1" style={{ marginTop: 10 }}>
        <button className="b s" onClick={() => setEdit(-1)}>+ নতুন প্রশ্ন</button>
      </div>

      {edit !== null && (
        <TagEditModal
          init={edit >= 0 ? list[edit] : null}
          lock="quiz"
          onSave={(cfg: any) => {
            const item = { ...(edit >= 0 ? list[edit] : {}), ...cfg, look: 'quiz', cid: cfg.cid || Date.now() + Math.floor(Math.random() * 1000) };
            save(edit >= 0 ? list.map((q, k) => (k === edit ? item : q)) : [...list, item]);
            setEdit(null);
          }}
          onDelete={edit >= 0 ? () => { save(list.filter((_, k) => k !== edit)); setEdit(null); } : undefined}
          onClose={() => setEdit(null)}
        />
      )}
    </>
  );
}
