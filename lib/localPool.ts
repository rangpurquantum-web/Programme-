// Offline PC version: a tiny stand-in for pg's Pool, backed by PGlite (a real Postgres that runs
// inside the app and keeps its data in a folder on the PC). The rest of the code keeps using
// pool.query(...) exactly as before.

type Res = { rows: any[]; rowCount: number };

const isPlainObject = (v: any) => v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof Uint8Array);

export async function openLocalPool(dir: string, mod?: any) {
  const name = '@electric-sql/pglite';
  const m: any = mod || (await import(/* webpackIgnore: true */ name));
  const Ctor = m.PGlite || m.default?.PGlite;
  const pg = new Ctor(dir);
  await pg.waitReady;

  // pg turns plain objects into JSON text; do the same here
  const norm = (p: any[]) => p.map((v) => (isPlainObject(v) ? JSON.stringify(v) : v));

  const run = async (text: string, params?: any[]): Promise<Res> => {
    if (!params || params.length === 0) {
      const rs: any[] = await pg.exec(text);
      const last = rs[rs.length - 1] || {};
      const rows = last.rows || [];
      return { rows, rowCount: last.affectedRows ?? rows.length };
    }
    const r = await pg.query(text, norm(params));
    return { rows: r.rows, rowCount: r.affectedRows ?? r.rows.length };
  };

  return {
    query: run,
    // PGlite runs one statement at a time, so a "client" is just the same connection
    connect: async () => ({ query: run, release() {} }),
    end: async () => pg.close(),
  };
}
