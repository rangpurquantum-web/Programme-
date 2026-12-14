import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { notifyChat } from '@/lib/push';
import { notifyChat } from '@/lib/push';

export const dynamic = 'force-dynamic';
type Ctx = { params: { id: string } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const g = global as unknown as { _chatReady?: Promise<unknown> };

async function ready() {
  const pool = await db();
  if (!g._chatReady) {
    g._chatReady = pool
      .query(`CREATE TABLE IF NOT EXISTS chat_messages (
        id bigserial PRIMARY KEY,
        program_id uuid NOT NULL,
        name text NOT NULL,
        text text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`)
      .then(() => pool.query('CREATE INDEX IF NOT EXISTS chat_messages_prog ON chat_messages (program_id, id)'))
      .catch((e) => {
        g._chatReady = undefined;
        throw e;
      });
  }
  await g._chatReady;
  return pool;
}

// Team chat for the people running the controller: GET ?after=<id> returns newer messages.
export async function GET(req: Request, { params }: Ctx) {
  if (!UUID.test(params.id)) return NextResponse.json([], { status: 404 });
  const after = Number(new URL(req.url).searchParams.get('after')) || 0;
  const pool = await ready();
  const r = after
    ? await pool.query('SELECT id, name, text, created_at FROM chat_messages WHERE program_id = $1 AND id > $2 ORDER BY id LIMIT 200', [params.id, after])
    : await pool.query('SELECT * FROM (SELECT id, name, text, created_at FROM chat_messages WHERE program_id = $1 ORDER BY id DESC LIMIT 60) t ORDER BY id', [params.id]);
  return NextResponse.json(r.rows);
}

export async function POST(req: Request, { params }: Ctx) {
  if (!UUID.test(params.id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || '').trim().slice(0, 30) || 'অজানা';
  const text = String(b.text || '').trim().slice(0, 500);
  if (!text) return NextResponse.json({ error: 'Empty' }, { status: 400 });
  const pool = await ready();
  const r = await pool.query('INSERT INTO chat_messages (program_id, name, text) VALUES ($1, $2, $3) RETURNING id, name, text, created_at', [params.id, name, text]);
  if (Math.random() < 0.05) await pool.query("DELETE FROM chat_messages WHERE created_at < now() - interval '7 days'").catch(() => {});
  // tell the others; a failed notification must never break sending
  await Promise.race([notifyChat(params.id, name, text).catch(() => {}), new Promise((res) => setTimeout(res, 5000))]);
  return NextResponse.json(r.rows[0]);
}
