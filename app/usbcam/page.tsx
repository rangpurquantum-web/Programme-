'use client';
import { useEffect, useRef, useState } from 'react';

export default function UsbCamPage() {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [map, setMap] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const video = useRef<HTMLVideoElement>(null);

  async function scan() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true });
      const all = await navigator.mediaDevices.enumerateDevices();
      s.getTracks().forEach((t) => t.stop());
      setDevices(all.filter((d) => d.kind === 'videoinput'));
      setMsg('');
    } catch {
      setMsg('ক্যামেরা পাওয়া যায়নি। USB কেবল দেখুন, অন্য সফটওয়্যারে ক্যামেরা খোলা থাকলে বন্ধ করুন।');
    }
  }
  useEffect(() => {
    try { setMap(JSON.parse(localStorage.getItem('pf-usb') || '{}')); } catch {}
    scan();
  }, []);

  async function choose(n: number, id: string) {
    const next = { ...map, [n]: id };
    setMap(next);
    localStorage.setItem('pf-usb', JSON.stringify(next));
    if (!id || id.startsWith('http')) return;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: id } } });
      (video.current!.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
      video.current!.srcObject = s;
    } catch { setMsg('এই ক্যামেরাটা খোলা যাচ্ছে না'); }
  }
  useEffect(() => {
    const v = video.current;
    return () => (v?.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: '#1e1e1e', color: '#eee', padding: 24, fontFamily: 'system-ui' }}>
      <a href="/home" style={{ color: '#aaa' }}>← তালিকা</a>
      <h2>USB ক্যামেরা</h2>
      {[1, 2, 3].map((n) => (
        <p key={n}>
          Cam {n}:{' '}
          <select value={map[n] || ''} onChange={(e) => choose(n, e.target.value)}>
            <option value="">USB নয় (ফোন ক্যামেরা)</option>
            {devices.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `ক্যামেরা ${i + 1}`}</option>)}
          </select>{' '}
          <input placeholder="ফোনের IP" defaultValue={(map[n] || '').match(/\/\/([^:]+)/)?.[1] || ''} key={map[n] || n}
            onBlur={(e) => { const ip = e.target.value.trim(); if (ip) choose(n, `http://${ip}:8555/video`); }} />
          {map[n]?.startsWith('http') && <img alt="" src={map[n]} style={{ display: 'block', width: 240, marginTop: 6 }} />}
        </p>
      ))}
      <button onClick={scan}>আবার খুঁজুন</button>
      {msg && <p style={{ color: '#ff8a80' }}>{msg}</p>}
      <video ref={video} autoPlay muted playsInline style={{ display: 'block', marginTop: 16, width: '100%', maxWidth: 560, background: '#000' }} />
    </div>
  );
}
