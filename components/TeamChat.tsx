'use client';
import { useEffect, useRef, useState } from 'react';
import { uploadToCloudinary } from '@/lib/cloudinaryUpload';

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
  const busyRef = useRef(false);
  const seen = useRef(false);
  const pull = useRef<() => Promise<void>>();
  const end = useRef<HTMLDivElement>(null);
  const [rec, setRec] = useState(false);
  const [secs, setSecs] = useState(0);
  const [busy, setBusy] = useState('');
  const mr = useRef<MediaRecorder | null>(null);
  const cancelled = useRef(false);
  const tick = useRef<any>(null);
  const [push, setPush] = useState<'na' | 'off' | 'on' | 'denied'>('na');

  const key64 = (s: string) => {
    const p = '='.repeat((4 - (s.length % 4)) % 4);
    const raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, (ch) => ch.charCodeAt(0));
  };
  const saveSub = async (sub: PushSubscription, n: string) => {
    await fetch(`/api/programs/${programId}/push`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: n, sub: sub.toJSON() }) });
  };
  useEffect(() => {
    (async () => {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
      if (Notification.permission === 'denied') { setPush('denied'); return; }
      const reg = await navigator.serviceWorker.ready;
      setPush((await reg.pushManager.getSubscription()) ? 'on' : 'off');
    })().catch(() => {});
  }, []);
  // keep the saved name up to date so you are not notified about your own messages
  useEffect(() => {
    if (push !== 'on' || !name) return;
    navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()).then((s) => s && saveSub(s, name)).catch(() => {});
  }, [push, name]);
  async function togglePush() {
    try {
      const n = askName();
      if (!n) return;
      const reg = await navigator.serviceWorker.ready;
      const cur = await reg.pushManager.getSubscription();
      if (cur) {
        await fetch(`/api/programs/${programId}/push`, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: cur.endpoint }) });
        await cur.unsubscribe();
        setPush('off');
        return;
      }
      if ((await Notification.requestPermission()) !== 'granted') { setPush('denied'); return; }
      const { key } = await (await fetch('/api/push/key', { cache: 'no-store' })).json();
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key64(key) });
      await saveSub(sub, n);
      setPush('on');
    } catch {
      setBusy('নোটিফিকেশন চালু করা যায়নি');
    }
  }

  useEffect(() => { setName(localStorage.getItem('pf_chat_name') || ''); }, []);
  useEffect(() => {
    openRef.current = open;
    if (open) setUnread(0);
  }, [open]);

  useEffect(() => {
    let stop = false;
    let t: any;
    const run = async () => {
      if (busyRef.current) return;
      busyRef.current = true;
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
      busyRef.current = false;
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
  async function startRec() {
    const n = askName();
    if (!n) return;
    if (!navigator.mediaDevices || typeof MediaRecorder === 'undefined') { setBusy('এই ব্রাউজারে ভয়েস রেকর্ড হবে না'); return; }
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { setBusy('মাইক্রোফোনের অনুমতি দিন'); return; }
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks: Blob[] = [];
    cancelled.current = false;
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = async () => {
      stream.getTracks().forEach((x) => x.stop());
      clearInterval(tick.current);
      setRec(false);
      if (cancelled.current || !chunks.length) return;
      const type = r.mimeType || mime || 'audio/webm';
      const file = new File([new Blob(chunks, { type })], `voice.${type.includes('mp4') ? 'm4a' : 'webm'}`, { type });
      try {
        setBusy('ভয়েস পাঠানো হচ্ছে…');
        const url = await uploadToCloudinary(file, () => {});
        await fetch(`/api/programs/${programId}/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: n, text: 'voice::' + url }) });
        setBusy('');
        pull.current?.();
      } catch { setBusy('ভয়েস পাঠানো যায়নি'); }
    };
    mr.current = r;
    r.start();
    setSecs(0);
    setRec(true);
    tick.current = setInterval(() => setSecs((s) => { if (s >= 179) r.state !== 'inactive' && r.stop(); return s + 1; }), 1000);
  }
  function stopRec(send: boolean) {
    cancelled.current = !send;
    if (mr.current && mr.current.state !== 'inactive') mr.current.stop();
  }
  useEffect(() => () => { cancelled.current = true; clearInterval(tick.current); if (mr.current && mr.current.state !== 'inactive') mr.current.stop(); }, []);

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
        Chat
        {unread > 0 && (
          <span style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, background: '#ff4d4d', color: '#fff', fontSize: 12, fontWeight: 700, lineHeight: '20px', padding: '0 5px' }}>{unread}</span>
        )}
      </button>
      {open && (
        <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 56, background: 'rgba(0,0,0,.6)', display: 'flex', alignItems: 'flex-end' }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', height: '75vh', display: 'flex', flexDirection: 'column', background: '#141b34', color: '#fff', borderRadius: '18px 18px 0 0', padding: 14, boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
              <b style={{ flex: 1, fontSize: 17 }}>টিম চ্যাট</b>
              {push !== 'na' && (
                <button
                  aria-label="Notifications"
                  onClick={push === 'denied' ? () => setBusy('ব্রাউজারের সেটিংস থেকে এই সাইটের নোটিফিকেশন অনুমতি দিন') : togglePush}
                  style={{ border: 0, background: 'none', fontSize: 18, padding: '4px 8px', cursor: 'pointer', opacity: push === 'on' ? 1 : 0.45 }}
                >{push === 'on' ? 'Alert on' : 'Alert off'}</button>
              )}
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
                      {m.text.startsWith('voice::') ? (
                        <audio controls preload="none" src={m.text.slice(7)} style={{ width: 'min(62vw, 250px)', height: 36 }} />
                      ) : (
                        <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.text}</div>
                      )}
                      <div style={{ fontSize: 11, opacity: 0.6, textAlign: 'right', marginTop: 2 }}>
                        {new Date(m.created_at).toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={end} />
            </div>
            {busy && <div style={{ color: '#f5c04a', fontSize: 13, marginTop: 6 }}>{busy}</div>}
            {rec ? (
              <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center' }}>
                <span style={{ flex: 1, color: '#ff4d4d', fontWeight: 700 }}>● রেকর্ড হচ্ছে {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</span>
                <button onClick={() => stopRec(false)} style={{ padding: '12px 16px', borderRadius: 10, border: 0, background: '#2a3560', color: '#fff', fontSize: 16, cursor: 'pointer' }}>✕</button>
                <button onClick={() => stopRec(true)} style={{ padding: '12px 18px', borderRadius: 10, border: 0, background: '#f5c04a', color: '#111', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>পাঠান</button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button aria-label="Voice message" onClick={startRec} style={{ padding: '0 14px', borderRadius: 10, border: 0, background: '#1b2340', color: '#fff', fontSize: 20, cursor: 'pointer' }}>Voice</button>
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
                  placeholder="মেসেজ লিখুন…"
                  style={{ flex: 1, minWidth: 0, padding: 12, fontSize: 16, borderRadius: 10, border: '1px solid #2a3560', background: '#0b1020', color: '#fff' }}
                />
                <button onClick={send} style={{ padding: '0 18px', borderRadius: 10, border: 0, background: '#f5c04a', color: '#111', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>পাঠান</button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
