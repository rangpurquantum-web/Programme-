import { db } from '@/lib/db';

const g = global as unknown as { _tsReady?: Promise<unknown> };

// Tag styles the user adds from the admin panel.
export async function tagStyleDb() {
  const pool = await db();
  if (!g._tsReady) {
    g._tsReady = pool
      .query(
        `CREATE TABLE IF NOT EXISTS tag_styles (
          id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
          name text NOT NULL,
          code text NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now()
        )`
      )
      .catch((e) => {
        g._tsReady = undefined;
        throw e;
      });
  }
  await g._tsReady;
  return pool;
}
