'use client';
import { useEffect, useRef, useState } from 'react';

type Msg = { id: string | number; name: string; text: string; created_at: string };

// Floating team chat for the people running the controller.
export default function TeamChat({ programId }: { programId: string }) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [unread, setUnread] = useState(0);
  const last = useRef(0);
  const openRef = useRef(false);
  const busy = useRef(false);
  const seen = useRef(false);
  const pull = useRef<() => Promise<void>>();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { setName(localStorage.getItem('pf_chat_name') || ''); }, []);
  useEffect(() => {
    openRef.current = open;
    if (open) setUnread(0);
  }, [open]);

  useEffect(() => {
    let stop = false;
    let t: any;
    const run = async () => {
      if (busy.current) return;
      busy.current = true;
      try {
        const r = await fetch(`/api/programs/${programId}/chat?after=${last.current}`, { cache: 'no-store' });
        if (r.ok && !stop) {
          const rows: Msg[] = await r.json();
          if (rows.length) {
            last.current = Number(rows[rows.length - 1].id);
            setMsgs((m) => [...m, ...rows]);
            const me = localStorage.getItem('pf_chat_name');
            if (!openRef.current && seen.current) setUnread((u) => u + rows.filter((x) => x.name !== me).length);
          }
          seen.current = true;
        }
      } catch {}
      busy.current = false;
    };
    pull.current = run;
    const loop = async () => {
      await run();
      if (!stop) t = setTimeout(loop, openRef.current ? 1500 : 4000);
    };
    loop();
    return () => { stop = true; clearTimeout(t); };
  }, [programId]);

  useEffect(() => { if (open) end.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, open]);

  function askName(force = false) {
    const cur = localStorage.getItem('pf_chat_name') || '';
    if (cur && !force) return cur;
    const n = window.prompt('আপনার নাম লিখুন', cur)?.trim().slice(0, 30);
    if (!n) return cur;
    localStorage.setItem('pf_chat_name', n);
    setName(n);
    return n;
  }
  function toggle() {
    if (!open && !askName()) return;
    setOpen(!open);
  }
  async function send() {
    const body = text.trim();
    const n = askName();
    if (!body || !n) return;
    setText('');
    try {
      await fetch(`/api/programs/${programId}/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: n, text: body }) });
    } catch {}
    pull.current?.();
  }

  return (
    <>
      <button
        aria-label="Team chat"
        onClick={toggle}
        style={{ position: 'fixed', right: 14, bottom: 96, zIndex: 40, width: 52, height: 52, borderRadius: '50%', border: 0, background: '#f5c04a', color: '#111', fontSize: 24, boxShadow: '0 4px 14px rgba(0,0,0,.5)', cursor: 'pointer' }}
      >
        💬
        {unread > 0 && (
          <span style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, background: '#ff4d4d', color: '#fff', fontSize: 12, fontWeight: 700, lineHeight: '20px', padding: '0 5px' }}>{unread}</span>
        )}
      </button>
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 56, background: 'rgba(0,0,0,.6)', display: 'flex', alignItems: 'flex-end' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', height: '75vh', display: 'flex', flexDirection: 'column', background: '#141b34', color: '#fff', borderRadius: '18px 18px 0 0', padding: 14, boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
              <b style={{ flex: 1, fontSize: 17 }}>💬 টিম চ্যাট</b>
              <button onClick={() => askName(true)} style={{ border: 0, background: 'none', color: '#8b95b8', fontSize: 13, cursor: 'pointer' }}>{name} ✏️</button>
              <button onClick={() => setOpen(false)} style={{ border: 0, background: 'none', color: '#8b95b8', fontSize: 18, padding: '4px 8px', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0' }}>
              {!msgs.length && <p style={{ color: '#8b95b8', textAlign: 'center', marginTop: 30 }}>এখনো কোনো মেসেজ নেই</p>}
              {msgs.map((m) => {
                const mine = m.name === name;
                return (
                  <div key={m.id} style={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
                    <div style={{ maxWidth: '80%', padding: '8px 12px', borderRadius: 14, background: mine ? '#f5c04a' : '#1b2340', color: mine ? '#111' : '#fff' }}>
                      {!mine && <div style={{ fontSize: 12, fontWeight: 700, color: '#f5c04a', marginBottom: 2 }}>{m.name}</div>}
                      <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.text}</div>
                      <div style={{ fontSize: 11, opacity: 0.6, textAlign: 'right', marginTop: 2 }}>
                        {new Date(m.created_at).toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={end} />
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
                placeholder="মেসেজ লিখুন…"
                style={{ flex: 1, padding: 12, fontSize: 16, borderRadius: 10, border: '1px solid #2a3560', background: '#0b1020', color: '#fff' }}
              />
              <button onClick={send} style={{ padding: '0 18px', borderRadius: 10, border: 0, background: '#f5c04a', color: '#111', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>পাঠান</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
