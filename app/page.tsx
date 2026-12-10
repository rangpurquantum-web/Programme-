'use client';
import { useEffect, useState } from 'react';
import Live from '@/app/live/[id]/page';

export default function Home() {
  const [id, setId] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let on = true;
    async function tick() {
      try {
        const r = await fetch('/api/programs/current', { cache: 'no-store' });
        if (r.ok && on) {
          const j = await r.json();
          setId(j.id || null);
        }
      } catch {}
    }
    tick();
    const h = setInterval(tick, 3000);
    return () => {
      on = false;
      clearInterval(h);
    };
  }, []);

  if (id) return <Live key={id} params={{ id }} />;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b1020', color: '#8b95b8', fontFamily: '"Hind Siliguri",system-ui,sans-serif', fontSize: 20 }}>
      {id === undefined ? 'লোড হচ্ছে…' : 'এখনো কোনো প্রোগ্রাম নেই'}
    </div>
  );
}
