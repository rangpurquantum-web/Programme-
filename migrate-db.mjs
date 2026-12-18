import pg from 'pg';

function mk(u) {
  const x = new URL(u);
  x.searchParams.delete('channel_binding');
  return new pg.Pool({ connectionString: x.toString(), ssl: { rejectUnauthorized: false }, max: 2 });
}
const oldP = mk(process.env.OLD_URL);
const newP = mk(process.env.NEW_URL);

const DDL = [
  `CREATE TABLE IF NOT EXISTS programs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL,
    items jsonb NOT NULL DEFAULT '[]',
    current_index int NOT NULL DEFAULT 0,
    is_live boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE programs ADD COLUMN IF NOT EXISTS start_at timestamptz`,
  `ALTER TABLE programs ADD COLUMN IF NOT EXISTS streams jsonb NOT NULL DEFAULT '[]'`,
  `ALTER TABLE programs ADD COLUMN IF NOT EXISTS background text NOT NULL DEFAULT ''`,
  `ALTER TABLE programs ADD COLUMN IF NOT EXISTS shown_at timestamptz`,
  `ALTER TABLE programs ADD COLUMN IF NOT EXISTS ui jsonb NOT NULL DEFAULT '{}'`,
  `CREATE TABLE IF NOT EXISTS media (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    url text NOT NULL UNIQUE,
    kind text NOT NULL,
    name text NOT NULL DEFAULT '',
    pages int,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS push_keys (id int PRIMARY KEY, pub text NOT NULL, priv text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS push_subs (
    endpoint text PRIMARY KEY,
    program_id uuid NOT NULL,
    name text NOT NULL,
    sub jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS chat_messages (
    id bigserial PRIMARY KEY,
    program_id uuid NOT NULL,
    name text NOT NULL,
    text text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS chat_messages_prog ON chat_messages (program_id, id)`,
  `CREATE TABLE IF NOT EXISTS sd_programs (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    ckey TEXT UNIQUE NOT NULL,
    dkey TEXT UNIQUE NOT NULL,
    sections JSONB NOT NULL DEFAULT '[]',
    state JSONB NOT NULL DEFAULT '{"index":0,"playing":false,"pos":0,"ts":0}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS sd_templates (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    html TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
];

const TABLES = ['programs', 'media', 'push_keys', 'push_subs', 'chat_messages', 'sd_programs', 'sd_templates'];
const SERIAL = ['chat_messages', 'sd_programs', 'sd_templates'];

async function main() {
  for (const q of DDL) await newP.query(q);
  console.log('নতুন ডেটাবেসে টেবিল তৈরি হয়েছে');

  for (const t of TABLES) {
    let rows = [];
    try {
      rows = (await oldP.query(`SELECT * FROM ${t}`)).rows;
    } catch (e) {
      console.log(t + ': পুরনো ডেটাবেসে নেই, বাদ');
      continue;
    }
    const types = {};
    (await newP.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = $1`, [t])).rows.forEach((c) => (types[c.column_name] = c.data_type));
    const c = await newP.connect();
    try {
      await c.query('BEGIN');
      for (const r of rows) {
        const cols = Object.keys(r);
        const vals = cols.map((k) => {
          const v = r[k];
          if (v === null || v === undefined) return null;
          if (types[k] === 'jsonb' || types[k] === 'json') return JSON.stringify(v);
          return v;
        });
        await c.query(
          `INSERT INTO ${t} (${cols.map((k) => '"' + k + '"').join(',')}) VALUES (${cols.map((_, i) => '$' + (i + 1)).join(',')}) ON CONFLICT DO NOTHING`,
          vals
        );
      }
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK');
      throw e;
    } finally {
      c.release();
    }
    if (SERIAL.includes(t)) {
      await newP.query(`SELECT setval(pg_get_serial_sequence('${t}','id'), COALESCE(MAX(id),1), MAX(id) IS NOT NULL) FROM ${t}`);
    }
  }

  console.log('---- যাচাই ----');
  for (const t of TABLES) {
    let a = 'নেই';
    try {
      a = (await oldP.query(`SELECT count(*) FROM ${t}`)).rows[0].count;
    } catch {}
    const b = (await newP.query(`SELECT count(*) FROM ${t}`)).rows[0].count;
    console.log(`${t}: পুরনো=${a} নতুন=${b} ${a === b ? '✅' : '❌'}`);
  }
  await oldP.end();
  await newP.end();
}

main().catch((e) => {
  console.error('ERROR:', e.message);
  process.exit(1);
});
