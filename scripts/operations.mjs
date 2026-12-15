// Operator-only entry point. Never receive passwords in command arguments.
import pg from 'pg';
import { pathToFileURL } from 'node:url';
import { password } from '../lib/password.mjs';

export async function provision(db, { role, email, name, secret }) {
  email = String(email ?? '').trim().toLowerCase();
  name = String(name ?? '').trim();
  if (!['editor', 'reviewer'].includes(role) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      name.length < 2 || name.length > 80 || typeof secret !== 'string' ||
      secret.trim() !== secret || /[\r\n]/.test(secret) ||
      secret.length < 16 || secret.length > 128)
    throw Error('Invalid staff input');

  // One statement, no role upgrades, password changes or verification claims.
  const result = await db.query(
    `WITH staff AS (
       INSERT INTO accounts(email,display_name,password_hash,role)
       VALUES($1,$2,$3,$4) ON CONFLICT(email) DO NOTHING RETURNING id,role
     )
     INSERT INTO audit_events(action,subject)
     SELECT 'provision-' || role, 'account:' || id FROM staff RETURNING subject`,
    [email, name, password(secret), role],
  );
  if (!result.rowCount) throw Error('Account already exists');
  return result.rows[0].subject;
}

export async function expire(db, apply = false) {
  const statement = (table) => apply
    ? `DELETE FROM ${table} WHERE expires_at<=now() RETURNING 1`
    : `SELECT 1 FROM ${table} WHERE expires_at<=now()`;
  const { rows } = await db.query(
    `WITH s AS (${statement('sessions')}), t AS (${statement('account_tokens')}),
          h AS (${statement('throttles')})
     SELECT (SELECT count(*)::int FROM s) sessions,
            (SELECT count(*)::int FROM t) tokens,
            (SELECT count(*)::int FROM h) throttles`,
  );
  return rows[0];
}

async function main() {
  const [operation, ...args] = process.argv.slice(2);
  if (!process.env.DATABASE_URL) throw Error('Database configuration missing');
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    if (operation === 'expire' && (!args.length || (args.length === 1 && args[0] === '--apply'))) {
      console.log({ applied: !!args.length, ...await expire(db, !!args.length) });
    } else if (operation === 'provision' && !args.length && !process.stdin.isTTY) {
      let raw = '';
      process.stdin.setEncoding('utf8');
      for await (const chunk of process.stdin) {
        raw += chunk;
        if (raw.length > 4096) throw Error('Oversized input');
      }
      console.log('Created', await provision(db, JSON.parse(raw)));
    } else {
      throw Error('Unknown operation');
    }
  } finally {
    await db.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(() => {
    console.error('Operation failed. Check private input, uniqueness and database access. See docs/OPERATIONS.md.');
    process.exitCode = 1;
  });
