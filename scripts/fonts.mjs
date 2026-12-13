// Finds font files (.ttf .otf .woff .woff2) and .zip files of fonts in public/fonts, app/fonts or fonts,
// then writes public/fonts/fonts.css and public/fonts/fonts.json. Runs before dev/build.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'public', 'fonts', '_up');
const EXT = /\.(ttf|otf|woff2?)$/i;
const SRC = ['public/fonts', 'app/fonts', 'fonts', 'Fonts', 'public/Fonts', 'font', 'public/font']
  .map((d) => path.join(ROOT, d))
  .filter((d) => fs.existsSync(d) && fs.statSync(d).isDirectory());

fs.mkdirSync(path.join(ROOT, 'public', 'fonts'), { recursive: true });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
console.log('fonts: looking in', SRC.map((d) => path.relative(ROOT, d)).join(', ') || '(no fonts folder)');

const found = new Map(); // file name -> bytes

function addFont(name, data) {
  const base = name.replace(/\\/g, '/').split('/').pop();
  if (!EXT.test(base) || base.startsWith('._')) return;
  found.set(base, data);
}

function unzip(file) {
  const b = fs.readFileSync(file);
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip file');
  const n = b.readUInt16LE(e + 10);
  let p = b.readUInt32LE(e + 16);
  let count = 0;
  for (let i = 0; i < n; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('bad zip directory');
    const method = b.readUInt16LE(p + 10);
    const csize = b.readUInt32LE(p + 20);
    const nl = b.readUInt16LE(p + 28), xl = b.readUInt16LE(p + 30), cl = b.readUInt16LE(p + 32);
    const off = b.readUInt32LE(p + 42);
    const name = b.toString('utf8', p + 46, p + 46 + nl);
    p += 46 + nl + xl + cl;
    count++;
    if (!EXT.test(name) || name.includes('__MACOSX')) continue;
    const ds = off + 30 + b.readUInt16LE(off + 26) + b.readUInt16LE(off + 28);
    const raw = b.subarray(ds, ds + csize);
    addFont(name, method === 0 ? raw : zlib.inflateRawSync(raw));
  }
  console.log(`fonts: ${path.relative(ROOT, file)} has ${count} files`);
}

function walk(d, out = []) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    if (f.name === '_up') continue;
    const full = path.join(d, f.name);
    if (f.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

for (const d of SRC) {
  for (const f of walk(d)) {
    if (/\.zip$/i.test(f)) {
      try { unzip(f); } catch (e) { console.warn('fonts: could not read', path.relative(ROOT, f), '-', e.message); }
    } else if (EXT.test(f)) addFont(f, fs.readFileSync(f));
  }
}

const W = { thin: 100, extralight: 200, ultralight: 200, light: 300, regular: 400, normal: 400, medium: 500, semibold: 600, demibold: 600, bold: 700, extrabold: 800, ultrabold: 800, black: 900, heavy: 900 };
const WORD = /^(thin|extralight|ultralight|light|regular|normal|medium|semibold|demibold|bold|extrabold|ultrabold|black|heavy)?(italic|oblique)?$/;

// "Anek Bangla Condensed Extra Bold" -> family "Anek Bangla Condensed", weight 800
function parseName(base) {
  const tokens = base.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s_,\-\[\]]+/).filter(Boolean);
  const v = tokens.findIndex((t) => /^variable/i.test(t));
  if (v > 0) return { family: tokens.slice(0, v).join(' '), weight: 400, italic: /italic/i.test(base), variable: true };
  for (let i = 1; i <= tokens.length; i++) {
    const rest = tokens.slice(i).join('').toLowerCase();
    const m = rest.match(WORD);
    if (!m) continue;
    return { family: tokens.slice(0, i).join(' '), weight: W[m[1] || 'regular'], italic: !!m[2], variable: false };
  }
  return { family: tokens.join(' '), weight: 400, italic: false, variable: false };
}
const rules = [];
const fams = new Set();
for (const [file, data] of [...found.entries()].sort()) {
  fs.writeFileSync(path.join(OUT, file), data);
  const { family, weight, italic, variable } = parseName(file.replace(EXT, ''));
  const fmt = /woff2$/i.test(file) ? 'woff2' : /woff$/i.test(file) ? 'woff' : /otf$/i.test(file) ? 'opentype' : 'truetype';
  rules.push(`@font-face{font-family:"${family}";src:url("/fonts/_up/${encodeURIComponent(file)}") format("${fmt}");font-weight:${variable ? '100 900' : weight};font-style:${italic ? 'italic' : 'normal'};font-display:swap}`);
  fams.add(family);
}
fs.writeFileSync(path.join(ROOT, 'public', 'fonts', 'fonts.css'), rules.join('\n') + '\n');
fs.writeFileSync(path.join(ROOT, 'public', 'fonts', 'fonts.json'), JSON.stringify([...fams].sort()));
console.log('fonts:', found.size, 'files,', fams.size, 'families:', [...fams].join(', '));
