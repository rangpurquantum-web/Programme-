export function parseFont(input: string): { family: string; href: string } | null {
  const s = (input || '').trim();
  if (!s) return null;
  const m = s.match(/https:\/\/fonts\.googleapis\.com\/[^'")\s<>]+/);
  if (m) {
    const href = m[0].replace(/&amp;/g, '&');
    const f = href.match(/[?&]family=([^:&]+)/);
    if (!f) return null;
    const family = decodeURIComponent(f[1].replace(/\+/g, ' ')).trim();
    return family ? { family, href } : null;
  }
  if (/^[A-Za-z0-9 \-]{2,60}$/.test(s)) {
    return {
      family: s,
      href: `https://fonts.googleapis.com/css2?family=${encodeURIComponent(s).replace(/%20/g, '+')}&display=swap`,
    };
  }
  return null;
}
