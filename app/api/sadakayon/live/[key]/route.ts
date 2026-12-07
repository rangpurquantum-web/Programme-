// @ts-nocheck
import { NextResponse } from 'next/server';
import { sdDb } from '@/lib/sadakayonDb';

export const dynamic = 'force-dynamic';

const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c])
    .replace(/\n/g, '<br>');

const fill = (html: string, vars: any) => html.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, k) => esc(vars[k]));

// ফর্মের ফিল্ডের মান সাধারণ টেক্সট বানায় (লিস্ট হলে জুড়ে দেয়)
const flat = (data: any) => {
  const o: any = {};
  for (const k of Object.keys(data || {})) {
    const v = data[k];
    o[k] = Array.isArray(v) ? v.map((it: any) => Object.values(it || {}).filter(Boolean).join(' — ')).join(' / ') : v;
  }
  return o;
};

async function find(pool: any, key: string) {
  const r = await pool.query('SELECT * FROM sd_programs WHERE ckey = $1 OR dkey = $1', [key]);
  return r.rows[0];
}

export async function GET(_: Request, { params }: { params: { key: string } }) {
  const pool = await sdDb();
  const row = await find(pool, params.key);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const act = row.sections.filter((s: any) => s.enabled !== false);
  const ids = [...new Set(act.filter((s: any) => s.kind === 'template').map((s: any) => Number(s.templateId)).filter(Boolean))];
  const tm: any = {};
  if (ids.length) {
    const r = await pool.query('SELECT id, html FROM sd_templates WHERE id = ANY($1::int[])', [ids]);
    r.rows.forEach((t: any) => (tm[t.id] = t.html));
  }

  const sections = act.map((s: any) => ({
    id: s.id,
    title: s.title,
    preset: s.preset,
    data: s.data,
    audioUrl: s.audioUrl || '',
    html: s.kind === 'custom' ? s.html || '' : s.kind === 'template' ? fill(tm[s.templateId] || '', s.vars || {}) : s.designHtml ? fill(s.designHtml, { ...flat(s.data), title: s.title }) : undefined,
  }));

  return NextResponse.json({
    name: row.name,
    role: params.key === row.ckey ? 'controller' : 'display',
    sections,
    state: row.state,
    now: Date.now(),
  });
}

export async function POST(req: Request, { params }: { params: { key: string } }) {
  const pool = await sdDb();
  const row = await find(pool, params.key);
  if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const { action, pos, index } = await req.json();
  const isCtl = params.key === row.ckey;
  if (!isCtl && action !== 'ended') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const n = row.sections.filter((s: any) => s.enabled !== false).length;
  const cl = (i: number) => Math.max(0, Math.min(Math.max(n - 1, 0), i));
  const now = Date.now();
  let s = row.state;
  const cur = s.playing ? s.pos + (now - s.ts) / 1000 : s.pos;

  if (action === 'goto') s = { index: cl(index), playing: false, pos: 0, ts: now };
  else if (action === 'next') s = { index: cl(s.index + 1), playing: false, pos: 0, ts: now };
  else if (action === 'prev') s = { index: cl(s.index - 1), playing: false, pos: 0, ts: now };
  else if (action === 'play') s = { ...s, playing: true, pos: pos ?? cur, ts: now };
  else if (action === 'pause') s = { ...s, playing: false, pos: pos ?? cur, ts: now };
  else if (action === 'seek') s = { ...s, pos: pos ?? cur, ts: now };
  else if (action === 'ended') {
    if (index !== s.index) return NextResponse.json({ ok: true }); // অন্য ডিসপ্লে আগেই এগিয়ে দিয়েছে
    s = { index: cl(s.index + 1), playing: false, pos: 0, ts: now };
  }

  await pool.query('UPDATE sd_programs SET state = $1 WHERE id = $2', [JSON.stringify(s), row.id]);
  return NextResponse.json({ ok: true });
}
