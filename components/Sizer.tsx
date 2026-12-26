'use client';
import { useEffect } from 'react';
import { walk } from './sizeItems';

export default function Sizer({ sizes }: { sizes?: Record<string, number> }) {
  (globalThis as any).__pfSizes = sizes || {};
  useEffect(() => {
    const apply = () => {
      if ((window as any).__pfDrag) return;
      walk(document, (el, k) => {
        const size = sizes?.[k], x = sizes?.['x|' + k], y = sizes?.['y|' + k];
        const moved = x !== undefined || y !== undefined;
        if (size === undefined && !moved && !el.dataset.pfs) return;
        el.dataset.pfs = '1';
        if (el.ownerDocument.defaultView.getComputedStyle(el).display === 'inline') el.style.display = 'inline-block';
        el.style.scale = String(size ?? 1);
        el.style.translate = `${x ?? 0}vw ${y ?? 0}vh`;
      });
    };
    apply();
    // new tags get their size and place before they are painted
    const watch = new MutationObserver(apply);
    watch.observe(document.body, { childList: true, subtree: true });
    const h = setInterval(apply, 500);
    return () => { watch.disconnect(); clearInterval(h); };
  }, [sizes]);
  return null;
}
