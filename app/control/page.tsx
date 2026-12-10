'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ControlHome() {
  const router = useRouter();
  const [msg, setMsg] = useState('লোড হচ্ছে…');

  useEffect(() => {
    let on = true;
    (async () => {
      try {
        const r = await fetch('/api/programs/current', { cache: 'no-store' });
        const j = await r.json();
        if (!on) return;
        if (j.id) router.replace(`/control/${j.id}`);
        else setMsg('কোনো প্রোগ্রাম নেই। আগে /admin থেকে একটা বানান।');
      } catch {
        if (on) setMsg('লোড করা গেল না। নেট দেখে আবার খুলুন।');
      }
    })();
    return () => {
      on = false;
    };
  }, [router]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b1020', color: '#8b95b8', fontFamily: '"Hind Siliguri",system-ui,sans-serif', fontSize: 18, padding: 20, textAlign: 'center' }}>
      {msg}
    </div>
  );
}
