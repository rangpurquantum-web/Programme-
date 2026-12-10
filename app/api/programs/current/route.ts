import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

// A live program first (most recently pushed); otherwise the newest program.
export async function GET() {
  const pool = await db();
  const r = await pool.query(
    `SELECT id FROM programs ORDER BY is_live DESC, (CASE WHEN is_live THEN shown_at END) DESC NULLS LAST, created_at DESC LIMIT 1`
  );
  return NextResponse.json({ id: r.rows[0]?.id ?? null });
}
