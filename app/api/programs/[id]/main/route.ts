import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Marks ONE program as the main one (the one /remote and /control open directly).
// It reuses the is_live column, so at most one program is marked at a time.
// { on: false } un-marks it.
export async function POST(req: Request, { params }: { params: { id: string } }) {
  if (!UUID.test(params.id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const pool = await db();
  if (b?.on === false) {
    await pool.query(`UPDATE programs SET is_live = false WHERE id = $1`, [params.id]);
  } else {
    const r = await pool.query(`SELECT 1 FROM programs WHERE id = $1`, [params.id]);
    if (!r.rows.length) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    await pool.query(`UPDATE programs SET is_live = (id = $1) WHERE is_live OR id = $1`, [params.id]);
  }
  return NextResponse.json({ ok: true });
}
