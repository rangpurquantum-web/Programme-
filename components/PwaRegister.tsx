'use client';
import { useEffect } from 'react';

export default function PwaRegister({ scope = '/control' }: { scope?: string }) {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope }).catch(() => {});
    }
  }, [scope]);
  return null;
}
