// @ts-nocheck
// ONLINE side. Protected by the SYNC_KEY environment variable (set it in Vercel).
import { NextResponse } from 'next/server';
import { TABLES, readTable, writeRow } from '@/lib/sync';

export const dynamic = 'force-dynamic';

function denied(req: Request) {
  if (process.env.LOCAL_MODE === '1') return NextResponse.json({ error: 'Not available' }, { status: 404 });
  const key = process.env.SYNC_KEY;
  if (!key) return NextResponse.json({ error: 'SYNC_KEY is not set on the server' }, { status: 503 });
  if (req.headers.get('x-sync-key') !== key) return NextResponse.json({ error: 'Wrong sync key' }, { status: 401 });
  return null;
}

export async function GET(req: Request) {
  const no = denied(req);
  if (no) return no;
  const table = new URL(req.url).searchParams.get('table');
  if (!table) {
    return NextResponse.json({
      cloud: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '',
      preset: process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '',
    });
  }
  if (!TABLES[table]) return NextResponse.json({ error: 'Unknown table' }, { status: 400 });
  return NextResponse.json({ rows: await readTable(table) });
}

export async function POST(req: Request) {
  const no = denied(req);
  if (no) return no;
  const { table, row, id } = await req.json();
  try {
    await writeRow(table, row, id);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
