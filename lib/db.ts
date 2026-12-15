import { Pool } from 'pg';
let pool: Pool | undefined;
export function db() {
  if (!process.env.DATABASE_URL) throw new Error('Database not configured');
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      connectionTimeoutMillis: 5000,
      statement_timeout: 12000,
    });
    pool.on('error', () =>
      console.error('Idle database connection interrupted'),
    );
  }
  return pool;
}
export async function query(sql: string, params: unknown[] = []) {
  return (await db().query(sql, params)).rows;
}
export async function transaction<T>(
  fn: (c: import('pg').PoolClient) => Promise<T>,
) {
  const c = await db().connect();
  try {
    await c.query('BEGIN');
    const r = await fn(c);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
