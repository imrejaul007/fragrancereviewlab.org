import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { provision, expire } from './operations.mjs';
import { verify } from '../lib/password.mjs';

export async function checkOperations(db) {
  await db.query('BEGIN');
  try {
    const input = {
      role: 'editor', email: 'staff@example.invalid', name: 'Private fixture',
      secret: randomBytes(32).toString('hex'),
    };
    await assert.rejects(provision(db, { ...input, role: 'owner' }), /Invalid/);
    await assert.rejects(provision(db, { ...input, secret: 'short' }), /Invalid/);
    const subject = await provision(db, input);
    const [a] = (await db.query('SELECT * FROM accounts WHERE email=$1', [input.email])).rows;
    assert.equal(subject, 'account:' + a.id);
    assert.equal(a.role, 'editor');
    assert.equal(a.verified_at, null);
    assert.ok(verify(input.secret, a.password_hash));
    assert.ok(!verify(input.secret + 'x', a.password_hash));
    assert.ok(!verify(input.secret, 'closed'));
    await assert.rejects(provision(db, { ...input, role: 'reviewer' }), /already exists/);
    const email = 'consumer@example.invalid';
    await db.query("INSERT INTO accounts(email,display_name,password_hash) VALUES($1,'Consumer','unused')", [email]);
    await assert.rejects(provision(db, { ...input, email: email.toUpperCase() }), /already exists/);
    assert.equal((await db.query('SELECT role FROM accounts WHERE email=$1', [email])).rows[0].role, 'consumer');
    for (const n of [-1, 1]) {
      const time = new Date(Date.now() + n * 86400000);
      await db.query('INSERT INTO sessions VALUES($1,$2,$3)', ['session'+n, a.id, time]);
      await db.query('INSERT INTO throttles VALUES($1,1,$2)', ['fixture'+n, time]);
      await db.query('INSERT INTO account_tokens(digest,account_id,purpose,expires_at) VALUES($1,$2,$3,$4)',
        ['code'+n, a.id, n === 1 ? 'verify' : 'recover', time]);
    }
    const one = { sessions: 1, tokens: 1, throttles: 1 };
    assert.deepEqual(await expire(db), one);
    assert.deepEqual(await expire(db, true), one);
    assert.deepEqual(await expire(db, true), { sessions: 0, tokens: 0, throttles: 0 });
    for (const table of ['sessions', 'account_tokens', 'throttles'])
      assert.equal((await db.query('SELECT 1 FROM ' + table + ' WHERE expires_at>now()')).rowCount, 1);
    console.log('Passed private staff provisioning, duplicate role and expiration checks');
  } finally {
    await db.query('ROLLBACK');
  }
}
