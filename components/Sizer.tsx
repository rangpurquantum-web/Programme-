'use client';
import { useEffect } from 'react';
import { walk } from './sizeItems';

export default function Sizer({ sizes }: { sizes?: Record<string, number> }) {
  (globalThis as any).__pfSizes = sizes || {};
  useEffect(() => {
    const apply = () => walk(document, (el, k) => {
      const s = sizes?.[k];
      if (s === undefined && !el.dataset.pfs) return;
      el.dataset.pfs = '1';
      if (el.ownerDocument.defaultView.getComputedStyle(el).display === 'inline') el.style.display = 'inline-block';
      el.style.scale = String(s ?? 1);
    });
    apply();
    const h = setInterval(apply, 500);
    return () => clearInterval(h);
  }, [sizes]);
  return null;
}
