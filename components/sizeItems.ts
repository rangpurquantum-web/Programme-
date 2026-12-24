export const ITEMS = [
  { k: 'lower', label: 'ট্যাগ', sel: '.tagbox', origin: 'center' },
  { k: 'main', label: 'মূল লেখা', sel: '.slide, .cap', origin: 'center' },
  { k: 'greet', label: 'সাজানো লেখা', sel: '#title', origin: 'top right' },
  { k: 'annc', label: 'ঘোষণা', sel: '.annc', origin: 'center' },
  { k: 'tick', label: 'টিকার', sel: '.tick', origin: 'bottom' },
  { k: 'live', label: 'LIVE badge', sel: '.livetag', origin: 'top left' },
];

export function find(doc: Document, k: string, sel: string): HTMLElement[] {
  if (k === 'greet') {
    const inner = doc.querySelector<HTMLIFrameElement>('iframe[title="greet"]')?.contentDocument;
    return inner ? Array.from(inner.querySelectorAll<HTMLElement>(sel)) : [];
  }
  return Array.from(doc.querySelectorAll<HTMLElement>(sel)).filter((el) => k !== 'lower' || el.childElementCount > 0);
}
