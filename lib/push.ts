import webpush from 'web-push';
import { db } from '@/lib/db';

const g = global as unknown as { _pushReady?: Promise<{ pub: string; priv: string }> };

// Creates the tables and the push keys (once, stored in the database) and returns the pool.
export async function pushReady() {
  const pool = await db();
  if (!g._pushReady) {
    g._pushReady = (async () => {
      await pool.query('CREATE TABLE IF NOT EXISTS push_keys (id int PRIMARY KEY, pub text NOT NULL, priv text NOT NULL)');
      await pool.query(`CREATE TABLE IF NOT EXISTS push_subs (
        endpoint text PRIMARY KEY,
        program_id uuid NOT NULL,
        name text NOT NULL,
        sub jsonb NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      )`);
      let r = await pool.query('SELECT pub, priv FROM push_keys WHERE id = 1');
      if (!r.rows[0]) {
        const k = webpush.generateVAPIDKeys();
        await pool.query('INSERT INTO push_keys (id, pub, priv) VALUES (1, $1, $2) ON CONFLICT (id) DO NOTHING', [k.publicKey, k.privateKey]);
        r = await pool.query('SELECT pub, priv FROM push_keys WHERE id = 1');
      }
      return { pub: r.rows[0].pub as string, priv: r.rows[0].priv as string };
    })().catch((e) => {
      g._pushReady = undefined;
      throw e;
    });
  }
  const keys = await g._pushReady;
  webpush.setVapidDetails('mailto:noreply@programflow.app', keys.pub, keys.priv);
  return { pool, pub: keys.pub };
}

// Sends a notification about a new chat message to everyone else who turned notifications on.
export async function notifyChat(programId: string, from: string, text: string) {
  const { pool } = await pushReady();
  const subs = await pool.query('SELECT endpoint, sub FROM push_subs WHERE program_id = $1 AND name <> $2', [programId, from]);
  if (!subs.rows.length) return;
  const body = text.startsWith('voice::') ? '🎤 ভয়েস মেসেজ' : text.slice(0, 120);
  const payload = JSON.stringify({ title: from, body, url: `/control/${programId}` });
  await Promise.allSettled(
    subs.rows.map(async (s: { endpoint: string; sub: any }) => {
      try {
        await webpush.sendNotification(s.sub, payload, { TTL: 60 });
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) await pool.query('DELETE FROM push_subs WHERE endpoint = $1', [s.endpoint]);
      }
    })
  );
}
