// @ts-nocheck
import { NextResponse } from 'next/server';
import { sdDb } from '@/lib/sadakayonDb';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const pool = await sdDb();
  const r = await pool.query('SELECT * FROM sd_programs WHERE id = $1', [params.id]);
  if (!r.rows[0]) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(r.rows[0]);
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const pool = await sdDb();
  const { name, sections } = await req.json();
  await pool.query('UPDATE sd_programs SET name = $1, sections = $2 WHERE id = $3', [name, JSON.stringify(sections || []), params.id]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const pool = await sdDb();
  await pool.query('DELETE FROM sd_programs WHERE id = $1', [params.id]);
  return NextResponse.json({ ok: true });
}
