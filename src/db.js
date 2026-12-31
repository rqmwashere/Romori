import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  ssl: process.env.DATABASE_URL?.includes('localhost') ? false : { rejectUnauthorized: false },
});

export async function query(sql, params = []) {
  return pool.query(sql, params);
}

export async function one(sql, params = []) {
  const r = await pool.query(sql, params);
  return r.rows[0] || null;
}

export async function many(sql, params = []) {
  const r = await pool.query(sql, params);
  return r.rows;
}

export async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function migrate() {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const dir = path.join(process.cwd(), 'sql');
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  for (const f of files) {
    await query(await fs.readFile(path.join(dir, f), 'utf8'));
    console.log('applied', f);
  }
  await pool.end();
}

if (process.argv[2] === 'migrate') {
  migrate().catch((e) => { console.error(e); process.exit(1); });
}