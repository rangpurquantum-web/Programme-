import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

// Which program the home page should show: a live one first (most recently pushed),
// otherwise the most recently used / created one.
export async function GET() {
  const pool = await db();
  const r = await pool.query(
    `SELECT id FROM programs ORDER BY is_live DESC, shown_at DESC NULLS LAST, created_at DESC LIMIT 1`
  );
  return NextResponse.json({ id: r.rows[0]?.id ?? null });
}
