// Scans public/fonts for font files (.ttf .otf .woff .woff2) and .zip files of fonts,
// then writes public/fonts/fonts.css and public/fonts/fonts.json. Runs before dev/build.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const DIR = path.join(process.cwd(), 'public', 'fonts');
const OUT = path.join(DIR, '_zip');
const EXT = /\.(ttf|otf|woff2?|TTF|OTF|WOFF2?)$/;
fs.mkdirSync(DIR, { recursive: true });
fs.rmSync(OUT, { recursive: true, force: true });

function unzip(file) {
  const b = fs.readFileSync(file);
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) return;
  const n = b.readUInt16LE(e + 10);
  let p = b.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) {
    const method = b.readUInt16LE(p + 10);
    const csize = b.readUInt32LE(p + 20);
    const nl = b.readUInt16LE(p + 28), xl = b.readUInt16LE(p + 30), cl = b.readUInt16LE(p + 32);
    const off = b.readUInt32LE(p + 42);
    const name = b.toString('utf8', p + 46, p + 46 + nl);
    p += 46 + nl + xl + cl;
    if (!EXT.test(name) || name.includes('__MACOSX')) continue;
    const ds = off + 30 + b.readUInt16LE(off + 26) + b.readUInt16LE(off + 28);
    const raw = b.subarray(ds, ds + csize);
    const data = method === 0 ? raw : zlib.inflateRawSync(raw);
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, path.basename(name)), data);
  }
}

function walk(d, out = []) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const full = path.join(d, f.name);
    if (f.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

for (const f of walk(DIR)) if (/\.zip$/i.test(f)) { try { unzip(f); } catch (e) { console.warn('fonts: could not read', f); } }

const W = { thin: 100, extralight: 200, ultralight: 200, light: 300, regular: 400, normal: 400, medium: 500, semibold: 600, demibold: 600, bold: 700, extrabold: 800, ultrabold: 800, black: 900, heavy: 900 };
const rules = [];
const fams = new Set();
for (const f of walk(DIR).filter((x) => EXT.test(x)).sort()) {
  const base = path.basename(f).replace(EXT, '');
  const [famRaw, ...rest] = base.split(/[-_](?=[A-Za-z])/);
  const tail = rest.join('').toLowerCase();
  const family = famRaw.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').trim();
  const italic = /italic|oblique/.test(tail);
  const variable = /variable|\[/.test(base.toLowerCase());
  let weight = 400;
  for (const k of Object.keys(W)) if (tail.replace(/italic|oblique/g, '').includes(k)) weight = W[k];
  const url = '/' + path.relative(path.join(process.cwd(), 'public'), f).split(path.sep).map(encodeURIComponent).join('/');
  const fmt = /woff2$/i.test(f) ? 'woff2' : /woff$/i.test(f) ? 'woff' : /otf$/i.test(f) ? 'opentype' : 'truetype';
  rules.push(`@font-face{font-family:"${family}";src:url("${url}") format("${fmt}");font-weight:${variable ? '100 900' : weight};font-style:${italic ? 'italic' : 'normal'};font-display:swap}`);
  fams.add(family);
}
fs.writeFileSync(path.join(DIR, 'fonts.css'), rules.join('\n') + '\n');
fs.writeFileSync(path.join(DIR, 'fonts.json'), JSON.stringify([...fams].sort()));
console.log('fonts:', fams.size, 'families');
