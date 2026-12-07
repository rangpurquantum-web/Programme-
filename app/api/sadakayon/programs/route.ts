// @ts-nocheck
import { NextResponse } from 'next/server';
import { sdDb, rid } from '@/lib/sadakayonDb';
import { defaultSections } from '@/lib/sadakayon/presets';

export const dynamic = 'force-dynamic';

export async function GET() {
  const pool = await sdDb();
  const r = await pool.query('SELECT id, name, ckey, dkey, created_at FROM sd_programs ORDER BY id DESC');
  return NextResponse.json(r.rows);
}

export async function POST(req: Request) {
  const pool = await sdDb();
  const { name, copyFrom } = await req.json();
  let sections = defaultSections();
  if (copyFrom) {
    const c = await pool.query('SELECT sections FROM sd_programs WHERE id = $1', [copyFrom]);
    if (c.rows[0]) sections = c.rows[0].sections;
  }
  const r = await pool.query(
    'INSERT INTO sd_programs (name, ckey, dkey, sections) VALUES ($1, $2, $3, $4) RETURNING id',
    [name || 'নতুন সাদাকায়ন', rid(), rid(), JSON.stringify(sections)]
  );
  return NextResponse.json(r.rows[0]);
}
