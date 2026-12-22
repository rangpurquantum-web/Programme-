import { NextResponse } from 'next/server';
import { tagStyleDb } from '@/lib/tagStyleDb';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  const pool = await tagStyleDb();
  const r = await pool.query(`SELECT id, name, code FROM tag_styles ORDER BY created_at`);
  return NextResponse.json(r.rows);
}

export async function POST(req: Request) {
  const { id, name, code } = await req.json();
  if (!String(name || '').trim() || !String(code || '').trim()) return NextResponse.json({ error: 'নাম আর কোড দিন' }, { status: 400 });
  const pool = await tagStyleDb();
  if (id && UUID.test(id)) await pool.query(`UPDATE tag_styles SET name = $2, code = $3 WHERE id = $1`, [id, String(name).trim(), code]);
  else await pool.query(`INSERT INTO tag_styles (name, code) VALUES ($1, $2)`, [String(name).trim(), code]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!UUID.test(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const pool = await tagStyleDb();
  await pool.query(`DELETE FROM tag_styles WHERE id = $1`, [id]);
  return NextResponse.json({ ok: true });
}
