export type Box = { left: number; top: number; width: number; height: number };

function keyOf(el: any): string {
  if (el.tagName === 'IMG') return 'i:' + String(el.getAttribute('src') || '').slice(-60);
  const t = Array.from(el.childNodes as any).filter((n: any) => n.nodeType === 3).map((n: any) => n.textContent).join('').trim();
  return t && !['STYLE', 'SCRIPT', 'OPTION'].includes(el.tagName) ? 't:' + t.slice(0, 60) : '';
}

export function walk(doc: Document, cb: (el: any, key: string, box: Box) => void, dx = 0, dy = 0) {
  doc.body?.querySelectorAll('*').forEach((el: any) => {
    const r = el.getBoundingClientRect();
    if (el.tagName === 'IFRAME') {
      if (el.contentDocument) walk(el.contentDocument, cb, dx + r.left, dy + r.top);
      return;
    }
    const k = keyOf(el);
    if (k) cb(el, k, { left: r.left + dx, top: r.top + dy, width: r.width, height: r.height });
  });
}
