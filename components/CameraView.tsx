'use client';
import { useEffect, useRef, useState } from 'react';
import { Room, RoomEvent, Track } from 'livekit-client';

function RemoteCamera({ cam = 1, sound }: { cam?: number; sound: boolean }) {
  const vref = useRef<HTMLVideoElement>(null);
  const aref = useRef<HTMLAudioElement>(null);
  const [state, setState] = useState<'wait' | 'live' | 'error'>('wait');
  const [fit, setFit] = useState<'cover' | 'contain'>('contain');
  const [mirror, setMirror] = useState(false);
  const [flip, setFlip] = useState(false);

  useEffect(() => {
    setFlip(new URLSearchParams(window.location.search).get('flip') === '1');
  }, []);

  const fitIt = () => {
    const v = vref.current;
    const box = v?.parentElement;
    if (!v || !box || !v.videoWidth || !v.videoHeight) return;
    const vr = v.videoWidth / v.videoHeight;
    const br = box.clientWidth / Math.max(box.clientHeight, 1);
    setFit(Math.abs(vr - br) / br < 0.2 ? 'cover' : 'contain');
  };

  useEffect(() => {
    window.addEventListener('resize', fitIt);
    document.addEventListener('fullscreenchange', fitIt);
    return () => {
      window.removeEventListener('resize', fitIt);
      document.removeEventListener('fullscreenchange', fitIt);
    };
  }, []);

  // one connection stays open; changing camera only switches which video is shown
  const wantRef = useRef('cam' + cam);
  const syncRef = useRef<() => void>(() => {});
  useEffect(() => {
    wantRef.current = 'cam' + cam;
    setState('wait');
    syncRef.current();
  }, [cam]);

  useEffect(() => {
    const h: { room: Room | null; dead: boolean } = { room: null, dead: false };

    async function start() {
      try {
        const res = await fetch('/api/livekit/view-token', { method: 'POST' });
        const d = await res.json();
        if (!res.ok || h.dead) throw new Error('token');
        const room = new Room({ adaptiveStream: false, dynacast: false });
        h.room = room;
        const sync = () => {
          let hasVideo = false;
          let front = false;
          room.remoteParticipants.forEach((p) => {
            if (p.identity !== wantRef.current) return;
            if (p.attributes?.facing === 'user') front = true;
            p.trackPublications.forEach((pub) => {
              const t = pub.track;
              if (!t) return;
              if (t.kind === Track.Kind.Video && vref.current) {
                t.attach(vref.current);
                hasVideo = true;
              }
              if (t.kind === Track.Kind.Audio && aref.current) t.attach(aref.current);
            });
          });
          setMirror(front);
          setState(hasVideo ? 'live' : 'wait');
        };
        syncRef.current = sync;
        room.on(RoomEvent.TrackSubscribed, sync);
        room.on(RoomEvent.TrackUnsubscribed, sync);
        room.on(RoomEvent.ParticipantConnected, sync);
        room.on(RoomEvent.ParticipantDisconnected, sync);
        room.on(RoomEvent.ParticipantAttributesChanged, sync);
        await room.connect(d.url, d.token);
        if (h.dead) {
          room.disconnect();
          return;
        }
        sync();
      } catch {
        if (!h.dead) {
          setState('error');
          setTimeout(() => {
            if (!h.dead) start();
          }, 4000);
        }
      }
    }

    start();
    return () => {
      h.dead = true;
      h.room?.disconnect();
    };
  }, []);

  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: state === 'live' ? 1 : 0 }}>
      <video
        ref={vref}
        autoPlay
        muted
        playsInline
        onLoadedMetadata={fitIt}
        onResize={fitIt}
        style={{
          width: '100%',
          height: '100%',
          objectFit: fit,
          transform: flip || mirror ? 'scaleX(-1)' : 'none',
        }}
      />
      <audio ref={aref} autoPlay muted={!sound} />
    </div>
  );
}

// Windows software: a USB camera chosen on /usbcam is opened directly on this PC (no internet)
const LOCAL = process.env.NEXT_PUBLIC_LOCAL_MODE === '1';

function UsbVideo({ id, show }: { id: string; show: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: any;
    let gone = false;
    async function open() {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: id }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
        if (gone) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (ref.current) ref.current.srcObject = s;
        s.getVideoTracks()[0].onended = () => { timer = setTimeout(open, 2000); }; // cable pulled: retry
      } catch {
        if (!gone) timer = setTimeout(open, 2000);
      }
    }
    open();
    return () => { gone = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, [id]);
  return <video ref={ref} autoPlay muted playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', background: '#000', opacity: show ? 1 : 0 }} />;
}

function PhoneVideo({ url, show }: { url: string; show: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let stop = false;
    let ctrl = new AbortController();
    async function run() {
      while (!stop) {
        ctrl = new AbortController();
        let timer = setTimeout(() => ctrl.abort(), 4000);
        try {
          const r = await fetch(url + '?raw=1', { cache: 'no-store', signal: ctrl.signal });
          const reader = r.body!.getReader();
          let buf = new Uint8Array(0);
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            clearTimeout(timer);
            timer = setTimeout(() => ctrl.abort(), 4000);
            const joined = new Uint8Array(buf.length + value.length);
            joined.set(buf);
            joined.set(value, buf.length);
            buf = joined;
            let last: Uint8Array | null = null;
            for (;;) {
              let end = -1;
              for (let i = 0; i + 3 < buf.length; i++) if (buf[i] === 13 && buf[i + 1] === 10 && buf[i + 2] === 13 && buf[i + 3] === 10) { end = i + 4; break; }
              if (end < 0) break;
              const len = Number(/Content-Length: (\d+)/.exec(new TextDecoder().decode(buf.subarray(0, end)))?.[1] || 0);
              if (buf.length < end + len) break;
              if (len) last = buf.slice(end, end + len);
              buf = buf.slice(end + len);
            }
            const c = ref.current;
            if (last && c) {
              const img = await createImageBitmap(new Blob([last], { type: 'image/jpeg' }));
              if (c.width !== img.width || c.height !== img.height) { c.width = img.width; c.height = img.height; }
              c.getContext('2d')!.drawImage(img, 0, 0);
              img.close();
              setOk(true);
            }
          }
        } catch {}
        clearTimeout(timer);
        if (!stop) await new Promise((res) => setTimeout(res, 800));
      }
    }
    run();
    return () => { stop = true; ctrl.abort(); };
  }, [url]);
  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', background: '#000', opacity: show && ok ? 1 : 0 }} />;
}

export default function CameraView(props: Parameters<typeof RemoteCamera>[0]) {
  const [map, setMap] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    const read = () => {
      try { setMap(LOCAL ? JSON.parse(localStorage.getItem('pf-usb') || '{}') : {}); } catch { setMap({}); }
    };
    read();
    window.addEventListener('storage', read);
    return () => window.removeEventListener('storage', read);
  }, []);
  if (!map) return null;
  const mine = map[String(props.cam)];
  if (!mine) return <RemoteCamera {...props} />;
  const ids = Array.from(new Set(Object.values(map).filter(Boolean)));
  return <>{ids.map((id) => id.startsWith('http') ? <PhoneVideo key={id} url={id} show={id === mine} /> : <UsbVideo key={id} id={id} show={id === mine} />)}</>;
}
