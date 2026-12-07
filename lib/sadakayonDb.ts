// @ts-nocheck
import { randomBytes } from 'crypto';
import { db } from '@/lib/db';

const g = global as unknown as { _sdReady?: Promise<unknown> };

export const rid = () => randomBytes(8).toString('hex');

export async function sdDb() {
  const pool = await db();
  if (!g._sdReady) {
    g._sdReady = (async () => {
      await pool.query(`CREATE TABLE IF NOT EXISTS sd_programs (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        ckey TEXT UNIQUE NOT NULL,
        dkey TEXT UNIQUE NOT NULL,
        sections JSONB NOT NULL DEFAULT '[]',
        state JSONB NOT NULL DEFAULT '{"index":0,"playing":false,"pos":0,"ts":0}',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);
      await pool.query(`CREATE TABLE IF NOT EXISTS sd_templates (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        html TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);
    })().catch((e) => {
      g._sdReady = undefined;
      throw e;
    });
  }
  await g._sdReady;
  return pool;
}
