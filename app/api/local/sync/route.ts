// @ts-nocheck
// OFFLINE PC side: pulls from / pushes to the online app, including the files.
import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { createHash, randomBytes } from 'crypto';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { filesDir, mimeOf } from '@/lib/localFiles';
import { TABLES, readTable, writeRow, hashRow } from '@/lib/sync';

export const dynamic = 'force-dynamic';

const CLOUD = /https:\/\/res\.cloudinary\.com\/[^\s"'()<>\\]+/g;
const LOCAL = /\/api\/local\/file\/[A-Za-z0-9._-]+/g;
const PREFIX = '/api/local/file/';

const stateFile = () => path.join(process.env.PF_DATA || '.', 'sync-state.json');
function loadState() {
  let s: any = {};
  try {
    s = JSON.parse(fs.readFileSync(stateFile(), 'utf8'));
  } catch {}
  return { url: '', key: '', base: {}, files: {}, ...s };
}
const saveState = (s: any) => fs.writeFileSync(stateFile(), JSON.stringify(s));

// change every string inside a row
function mapStrings(v: any, fn: (s: string) => string): any {
  if (typeof v === 'string') return fn(v);
  if (Array.isArray(v)) return v.map((x) => mapStrings(x, fn));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mapStrings(x, fn)]));
  return v;
}
const findAll = (row: any, re: RegExp) => Array.from(new Set(JSON.stringify(row).match(re) || []));

// local link -> the online link it came from / was uploaded to
const toOnline = (row: any, s: any) => mapStrings(row, (t) => t.replace(LOCAL, (m) => s.files[m.slice(PREFIX.length)] || m));

async function download(url: string, s: any) {
  const ext = (path.extname(url.split('?')[0]).match(/^\.[A-Za-z0-9]{1,8}$/) || [''])[0].toLowerCase();
  const name = 'c-' + createHash('sha1').update(url).digest('hex').slice(0, 20) + ext;
  const file = path.join(filesDir(), name);
  if (!fs.existsSync(file)) {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok || !res.body) throw new Error(`ফাইল নামেনি (${res.status})`);
    const part = file + '.part';
    await pipeline(Readable.fromWeb(res.body as any), fs.createWriteStream(part));
    await fs.promises.rename(part, file);
  }
  s.files[name] = url;
  return PREFIX + name;
}

async function upload(name: string, cfg: any) {
  if (!cfg.cloud || !cfg.preset) throw new Error('অনলাইনে Cloudinary সেট করা নেই');
  const blob = await (fs as any).openAsBlob(path.join(filesDir(), name), { type: mimeOf(name) });
  const CHUNK = 6 * 1024 * 1024;
  const uid = randomBytes(8).toString('hex');
  let out: any = {};
  for (let start = 0; start < blob.size; start += CHUNK) {
    const end = Math.min(start + CHUNK, blob.size);
    const fd = new FormData();
    fd.append('file', blob.slice(start, end, blob.type), name);
    fd.append('upload_preset', cfg.preset);
    const headers: Record<string, string> =
      blob.size > CHUNK ? { 'X-Unique-Upload-Id': uid, 'Content-Range': `bytes ${start}-${end - 1}/${blob.size}` } : {};
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloud}/auto/upload`, { method: 'POST', body: fd, headers });
    out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out?.error?.message || 'ফাইল আপলোড হয়নি');
  }
  if (!out.secure_url) throw new Error('ফাইল আপলোড শেষ হয়নি');
  return out.secure_url;
}

export async function GET() {
  if (process.env.LOCAL_MODE !== '1') return NextResponse.json({ error: 'Not available' }, { status: 404 });
  const s = loadState();
  return NextResponse.json({ url: s.url, hasKey: !!s.key });
}

let busy = false;

export async function POST(req: Request) {
  if (process.env.LOCAL_MODE !== '1') return NextResponse.json({ error: 'Not available' }, { status: 404 });
  // only the PC itself may sync, not phones on the same Wi-Fi
  const host = (req.headers.get('host') || '').split(':')[0];
  if (host !== 'localhost' && host !== '127.0.0.1') return NextResponse.json({ error: 'সিঙ্ক শুধু পিসি থেকে করা যায়' }, { status: 403 });
  if (busy) return NextResponse.json({ error: 'সিঙ্ক চলছে' }, { status: 409 });
  busy = true;
  const s = loadState();
  try {
    const body = await req.json();
    const pull = body.direction === 'pull';
    const force = !!body.force;
    const url = String(body.url || s.url).trim().replace(/\/+$/, '');
    const key = String(body.key || (url === s.url ? s.key : '')).trim();
    if (!url || !key) throw new Error('অনলাইন লিংক আর সিঙ্ক কী দিন');

    const online = async (query: string, init: any = {}) => {
      const res = await fetch(`${url}/api/sync${query}`, {
        ...init,
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', 'x-sync-key': key },
      });
      const j: any = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || `অনলাইন সার্ভার সাড়া দেয়নি (${res.status})`);
      return j;
    };

    const cfg = await online('');
    if (s.url && s.url !== url) s.base = {};
    s.url = url;
    s.key = key;
    fs.mkdirSync(filesDir(), { recursive: true });

    let added = 0;
    let updated = 0;
    const conflicts: string[] = [];
    const errors: string[] = [];

    for (const table of Object.keys(TABLES)) {
      const keyOf = TABLES[table].key;
      const remote = (await online(`?table=${table}`)).rows;
      const local = await readTable(table);
      const source = pull ? remote : local;
      const dest = new Map((pull ? local : remote).map((r: any) => [keyOf(r), r]));

      for (let row of source) {
        const id = keyOf(row);
        const baseKey = `${table}:${id}`;
        const label = `${table}: ${row.title || row.name || id}`;
        try {
          const other: any = dest.get(id);
          const base = s.base[baseKey];
          const mine = hashRow(table, pull ? row : toOnline(row, s));
          const theirs = other ? hashRow(table, pull ? toOnline(other, s) : other) : null;

          if (mine === theirs) {
            s.base[baseKey] = mine;
            continue;
          }
          if (!force) {
            if (base === mine) continue; // nothing new on the source side
            // changed (or deleted) on the other side too: do not overwrite
            if (base ? theirs !== base : theirs !== null) {
              conflicts.push(label);
              continue;
            }
          }

          if (pull) {
            const map: Record<string, string> = {};
            for (const u of findAll(row, CLOUD)) map[u] = await download(u, s);
            row = mapStrings(row, (t) => t.replace(CLOUD, (m) => map[m] || m));
            await writeRow(table, row, other?.id);
            s.base[baseKey] = mine;
          } else {
            for (const u of findAll(row, LOCAL)) {
              const name = u.slice(PREFIX.length);
              if (!s.files[name]) {
                s.files[name] = await upload(name, cfg);
                saveState(s);
              }
            }
            const out = toOnline(row, s);
            await online('', { method: 'POST', body: JSON.stringify({ table, row: out, id: other?.id }) });
            s.base[baseKey] = hashRow(table, out);
          }
          if (other) updated++;
          else added++;
        } catch (e: any) {
          errors.push(`${label} — ${e.message}`);
        }
      }
    }
    return NextResponse.json({ added, updated, conflicts, errors });
  } catch (e: any) {
    return NextResponse.json({ error: e.message === 'fetch failed' ? 'ইন্টারনেট বা লিংক ঠিক নেই' : e.message }, { status: 400 });
  } finally {
    saveState(s);
    busy = false;
  }
}
