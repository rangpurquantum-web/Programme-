// Find and swap the fonts used inside custom code (font-family + Google Fonts links)
const GENERIC = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|inherit|initial|unset|ui-\w+|-apple-system|blinkmacsystemfont|segoe ui|arial|helvetica|georgia|times new roman|verdana|tahoma)$/i;

export function listFonts(code: string): string[] {
  const out = new Set<string>();
  for (const m of code.matchAll(/font-family\s*:\s*([^;}<>]+)/gi)) {
    for (const part of m[1].split(',')) {
      const n = part.trim().replace(/^['"]|['"]$/g, '').trim();
      if (n && !GENERIC.test(n) && !n.includes('(')) out.add(n);
    }
  }
  for (const m of code.matchAll(/[?&]family=([^:&"'<>\s]+)/g)) out.add(decodeURIComponent(m[1].replace(/\+/g, ' ')));
  return [...out];
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// google = true: also point Google Fonts links at the new font
export function swapFont(code: string, from: string, to: string, google: boolean): string {
  let c = code.split(`'${from}'`).join(`'${to}'`).split(`"${from}"`).join(`"${to}"`);
  c = c.replace(new RegExp(`(font-family\\s*:[^;}"]*?)(?<=[:,\\s])${esc(from)}(?=\\s*[,;}"])`, 'gi'), `$1'${to}'`);
  if (google) {
    const q = encodeURIComponent(to).replace(/%20/g, '+');
    c = c.replace(new RegExp(`family=${esc(from).replace(/ /g, '(?:\\+|%20)')}(?::[^&"'<>\\s]*)?`, 'g'), `family=${q}`);
  }
  if (google && !c.includes('family=' + encodeURIComponent(to).replace(/%20/g, '+'))) {
    c = `<link data-keep href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(to).replace(/%20/g, '+')}&display=swap" rel="stylesheet">` + c;
  }
  return c;
}

// Removes Google Fonts links / @imports pasted with custom code (fonts are chosen manually instead).
// Links added by swapFont carry data-keep and stay.
export function stripFontLinks(code: string): string {
  return code
    .replace(/<link\b[^>]*fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*/gi, (m) => (/data-keep/.test(m) ? m : ''))
    .replace(/@import\s+(?:url\()?\s*['"]?[^;)'"]*fonts\.googleapis\.com[^;]*;\s*/gi, '');
}
