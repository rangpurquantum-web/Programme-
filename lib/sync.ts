// @ts-nocheck
// Shared part of online <-> offline sync. Live state (current slide, is_live) is never synced.
import { createHash } from 'crypto';
import { db } from '@/lib/db';
import { mediaDb } from '@/lib/mediaDb';
import { sdDb } from '@/lib/sadakayonDb';
import { tagStyleDb } from '@/lib/tagStyleDb';

// key = how the same row is recognised on both sides; skip = columns that are not copied
export const TABLES = {
  tag_styles: { key: (r) => r.id, skip: [] },
  programs: { key: (r) => r.id, skip: ['current_index', 'is_live', 'shown_at'] },
  backgrounds: { key: (r) => r.id, skip: [] },
  media: { key: (r) => r.id, skip: [] },
  sd_programs: { key: (r) => r.ckey, skip: ['id', 'state'] },
  sd_templates: { key: (r) => new Date(r.created_at).toISOString(), skip: ['id'] },
};

async function ready() {
  await mediaDb();
  await sdDb();
  await tagStyleDb();
  return db();
}

export async function readTable(table: string) {
  if (!TABLES[table]) throw new Error('Unknown table');
  const pool = await ready();
  const r = await pool.query(`SELECT to_jsonb(t) AS j FROM ${table} t`);
  return r.rows.map((x) => x.j);
}

// Updates the row if `id` is given, otherwise adds it.
export async function writeRow(table: string, row: any, id?: any) {
  if (!TABLES[table]) throw new Error('Unknown table');
  const pool = await ready();
  const cols = Object.keys(row).filter((c) => /^[a-z_]+$/.test(c) && !TABLES[table].skip.includes(c));
  const list = cols.map((c) => `"${c}"`).join(', ');
  const from = `SELECT ${list} FROM jsonb_populate_record(NULL::${table}, $1::jsonb)`;
  const json = JSON.stringify(row);
  if (id === undefined) await pool.query(`INSERT INTO ${table} (${list}) ${from}`, [json]);
  else await pool.query(`UPDATE ${table} SET (${list}) = (${from}) WHERE id::text = $2`, [json, String(id)]);
}

const stable = (v: any): string => {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + stable(v[k])).join(',')}}`;
  if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d/.test(v) && !isNaN(Date.parse(v))) return JSON.stringify(new Date(v).toISOString());
  return JSON.stringify(v ?? null);
};

export function hashRow(table: string, row: any) {
  const copy = { ...row };
  for (const c of [...TABLES[table].skip, 'created_at']) delete copy[c];
  return createHash('sha1').update(stable(copy)).digest('hex');
}
