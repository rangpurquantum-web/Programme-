import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

// সেভ করা ব্যাকগ্রাউন্ডের লাইব্রেরি (সব প্রোগ্রামের জন্য এক জায়গায়)
export async function GET() {
  const pool = await db();
  const r = await pool.query(`SELECT id, name, value FROM backgrounds ORDER BY created_at DESC`);
  return NextResponse.json(r.rows);
}

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const name = String(b?.name || '').trim();
  const value = String(b?.value ?? '');
  if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  if (!value) return NextResponse.json({ error: 'Background is empty' }, { status: 400 });
  const pool = await db();
  const r = await pool.query(`INSERT INTO backgrounds (name, value) VALUES ($1, $2) RETURNING id, name, value`, [name.slice(0, 80), value.slice(0, 200000)]);
  return NextResponse.json(r.rows[0], { status: 201 });
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Bad id' }, { status: 400 });
  const pool = await db();
  await pool.query(`DELETE FROM backgrounds WHERE id = $1`, [id]);
  return NextResponse.json({ ok: true });
}
