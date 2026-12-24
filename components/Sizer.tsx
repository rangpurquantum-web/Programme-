'use client';
import { useEffect } from 'react';
import { ITEMS, find } from './sizeItems';

export default function Sizer({ sizes }: { sizes?: Record<string, number> }) {
  useEffect(() => {
    const apply = () => ITEMS.forEach((it) => find(document, it.k, it.sel).forEach((el) => {
      (el.style as any).scale = String(sizes?.[it.k] ?? 1);
      if (it.k === 'greet') return;
      const tag = it.k === 'lower' ? el.querySelector<HTMLElement>('.lt3w') : null;
      el.style.transformOrigin = tag ? (tag.style.right ? 'right bottom' : 'left bottom') : it.origin;
    }));
    apply();
    const h = setInterval(apply, 500);
    return () => clearInterval(h);
  }, [sizes]);
  return null;
}
