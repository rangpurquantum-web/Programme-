// @ts-nocheck
import { NextResponse } from 'next/server';
import { sdDb } from '@/lib/sadakayonDb';

export const dynamic = 'force-dynamic';

export async function GET() {
  const pool = await sdDb();
  const r = await pool.query('SELECT id, name, html FROM sd_templates ORDER BY id DESC');
  return NextResponse.json(r.rows);
}

export async function POST(req: Request) {
  const pool = await sdDb();
  const { name, html } = await req.json();
  const r = await pool.query('INSERT INTO sd_templates (name, html) VALUES ($1, $2) RETURNING id', [name || 'টেমপ্লেট', html || '']);
  return NextResponse.json(r.rows[0]);
}

export async function DELETE(req: Request) {
  const pool = await sdDb();
  const id = new URL(req.url).searchParams.get('id');
  await pool.query('DELETE FROM sd_templates WHERE id = $1', [id]);
  return NextResponse.json({ ok: true });
}
