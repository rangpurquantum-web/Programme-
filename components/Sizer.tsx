'use client';
import { useEffect } from 'react';
import { ITEMS, find } from './sizeItems';

export default function Sizer({ sizes }: { sizes?: Record<string, number> }) {
  useEffect(() => {
    const apply = () => ITEMS.forEach((it) => find(document, it.k, it.sel).forEach((el) => {
      (el.style as any).scale = String(sizes?.[it.k] ?? 1);
      if (it.k !== 'greet') el.style.transformOrigin = it.origin;
    }));
    apply();
    const h = setInterval(apply, 500);
    return () => clearInterval(h);
  }, [sizes]);
  return null;
}
