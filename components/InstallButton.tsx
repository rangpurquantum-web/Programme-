'use client';
import { useEffect, useState } from 'react';

type BIPEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const KEY = 'pf-install-dismissed';

export default function InstallButton({ label = 'Controller' }: { label?: string }) {
  const [ev, setEv] = useState<BIPEvent | null>(null);
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(KEY + label) === '1';
    } catch {}
    if (standalone || dismissed) return;
    setShow(true);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));

    const onBip = (e: Event) => {
      e.preventDefault();
      setEv(e as BIPEvent);
    };
    const onInstalled = () => {
      setEv(null);
      setShow(false);
    };
    window.addEventListener('beforeinstallprompt', onBip);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBip);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (!show) return null;

  async function install() {
    if (!ev) {
      setHelp((h) => !h);
      return;
    }
    try {
      await ev.prompt();
      const c = await ev.userChoice;
      setEv(null);
      if (c.outcome === 'accepted') setShow(false);
    } catch {}
  }

  function close() {
    try {
      localStorage.setItem(KEY + label, '1');
    } catch {}
    setShow(false);
  }

  return (
    <div style={{ background: '#10172e', color: '#fff', borderBottom: '1px solid #1d2748', padding: '8px 12px', fontFamily: '"Hind Siliguri",system-ui,sans-serif', fontSize: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ flex: 1 }}>📲 {label}-কে অ্যাপ হিসেবে রাখুন</span>
        <button
          onClick={install}
          style={{ border: 0, borderRadius: 99, padding: '8px 16px', fontWeight: 700, fontSize: 14, cursor: 'pointer', background: 'linear-gradient(135deg,#f5c04a,#e8913a)', color: '#111' }}
        >
          Install
        </button>
        <button onClick={close} aria-label="Close" style={{ border: 0, background: 'none', color: '#8b95b8', fontSize: 18, cursor: 'pointer', padding: '4px 6px' }}>
          ✕
        </button>
      </div>
      {help && (
        <p style={{ margin: '8px 0 2px', color: '#8b95b8', lineHeight: 1.5 }}>
          {ios
            ? 'Safari-র নিচে Share বাটন চাপুন, তারপর "Add to Home Screen"।'
            : 'Chrome-এর ⋮ মেনু খুলে "Install app" বা "Add to Home screen" চাপুন। না দেখালে পেজটা একবার রিলোড করে আবার চেষ্টা করুন।'}
        </p>
      )}
    </div>
  );
}
