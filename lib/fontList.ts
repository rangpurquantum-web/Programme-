export const GF: string[] = [
  'Anek Bangla',
  'Hind Siliguri',
  'Noto Sans Bengali',
  'Noto Serif Bengali',
  'Galada',
  'Atma',
  'Baloo Da 2',
  'Tiro Bangla',
  'Mina',
];

export const FONT_OPTS: [string, string][] = GF.map((n): [string, string] => ['gf:' + n, n]);

export function gfFamily(c: any): string | undefined {
  const f = String(c?.font || '');
  return f.startsWith('gf:') ? '"' + f.slice(3) + '", sans-serif' : undefined;
}

export function gfLink(c: any): string {
  const f = String(c?.font || '');
  if (!f.startsWith('gf:')) return '';
  return "@import url('https://fonts.googleapis.com/css2?family=" + encodeURIComponent(f.slice(3)).replace(/%20/g, '+') + "&display=swap');";
}
