import pg from 'pg';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
if (!process.env.DATABASE_URL) throw Error('DATABASE_URL required');
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
const dir = new URL('../db/', import.meta.url);
const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
await c.connect();
try {
  await c.query('BEGIN');
  await c.query("SELECT pg_advisory_xact_lock(hashtext('frl-migrations'))");
  await c.query(
    'CREATE TABLE IF NOT EXISTS frl_migrations(name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())',
  );
  const applied = (
    await c.query('SELECT name,checksum FROM frl_migrations ORDER BY name')
  ).rows;
  if (applied.length > files.length) throw Error('Missing applied migrations');
  for (const [i, name] of files.entries()) {
    if (!name.startsWith(String(i + 1).padStart(3, '0') + '_'))
      throw Error('Out of sequence migration ' + name);
    const sql = await readFile(new URL(name, dir), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    if (applied[i]) {
      if (applied[i].name !== name || applied[i].checksum !== checksum)
        throw Error('Changed migration ' + name);
      continue;
    }
    await c.query(sql);
    await c.query('INSERT INTO frl_migrations(name,checksum) VALUES($1,$2)', [
      name,
      checksum,
    ]);
    console.log('Applied', name);
  }
  await c.query('COMMIT');
  console.log('Schema ready');
} catch (e) {
  await c.query('ROLLBACK');
  throw e;
} finally {
  await c.end();
}
