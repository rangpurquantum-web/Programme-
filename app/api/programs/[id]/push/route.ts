import { NextResponse } from 'next/server';
import { pushReady } from '@/lib/push';

export const dynamic = 'force-dynamic';
type Ctx = { params: { id: string } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Saves (or updates) this device's notification subscription for the program's team chat.
export async function POST(req: Request, { params }: Ctx) {
  if (!UUID.test(params.id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const sub = b.sub;
  if (!sub || typeof sub.endpoint !== 'string' || !sub.keys) return NextResponse.json({ error: 'Bad subscription' }, { status: 400 });
  const name = String(b.name || '').trim().slice(0, 30) || 'অজানা';
  const { pool } = await pushReady();
  await pool.query(
    `INSERT INTO push_subs (endpoint, program_id, name, sub) VALUES ($1, $2, $3, $4::jsonb)
     ON CONFLICT (endpoint) DO UPDATE SET program_id = EXCLUDED.program_id, name = EXCLUDED.name, sub = EXCLUDED.sub`,
    [sub.endpoint, params.id, name, JSON.stringify(sub)]
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: Ctx) {
  if (!UUID.test(params.id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const { pool } = await pushReady();
  await pool.query('DELETE FROM push_subs WHERE endpoint = $1 AND program_id = $2', [String(b.endpoint || ''), params.id]);
  return NextResponse.json({ ok: true });
}
