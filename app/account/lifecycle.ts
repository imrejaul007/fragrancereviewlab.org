'use server';
import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import {
  originOK,
  user,
  logout,
  verify,
  hash,
  password,
  throttle,
} from '../../lib/auth';
import { mailReady } from '../../lib/accounts';
import { query, transaction } from '../../lib/db';
const field = (f: FormData, k: string) =>
  String(f.get(k) ?? '')
    .trim()
    .slice(0, 254);
function done(s: string): never {
  redirect('/account?message=' + encodeURIComponent(s));
}
export async function sendCode(f: FormData) {
  if (!(await originOK()) || !mailReady()) throw Error('Mail unavailable');
  const me = await user(),
    purpose = f.get('purpose') === 'verify' ? 'verify' : 'recover';
  const email = field(f, 'email').toLowerCase();
  if (purpose === 'verify' && !me) throw Error('Sign in to verify');
  const response =
    'If eligible, check your email for a single-use code valid for 15 minutes.';
  if (
    !(await throttle(
      'mail',
      purpose === 'verify' ? String(me?.id) : email,
      3,
    )) ||
    !(await throttle('mail-global', 'all', 120))
  )
    done(response);
  const [a] = await query(
    "SELECT id,email FROM accounts WHERE closed_at IS NULL AND (($1='verify' AND id=$2 AND verified_at IS NULL) OR ($1='recover' AND email=$3 AND verified_at IS NOT NULL AND role='consumer'))",
    [purpose, me?.id ?? null, email],
  );
  if (a) {
    const code = randomBytes(24).toString('hex');
    await query(
      "INSERT INTO account_tokens(digest,account_id,purpose,expires_at) VALUES($1,$2,$3,now()+interval '15 minutes') ON CONFLICT(account_id,purpose) DO UPDATE SET digest=excluded.digest,expires_at=excluded.expires_at",
      [hash(code), a.id, purpose],
    );
    try {
      const res = await fetch(process.env.MAIL_WEBHOOK_URL!, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
        headers: {
          Authorization: 'Bearer ' + process.env.MAIL_WEBHOOK_SECRET,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: a.email,
          purpose,
          code,
          expiresMinutes: 15,
        }),
      });
      if (!res.ok) throw Error('Delivery failed');
    } catch {
      await query('DELETE FROM account_tokens WHERE digest=$1', [hash(code)]);
      console.error('Account mail delivery failed');
    }
  }
  done(response);
}
export async function redeem(f: FormData) {
  if (!(await originOK())) throw Error('Invalid request');
  const code = field(f, 'code'),
    me = await user(),
    pass = field(f, 'password');
  const purpose = me ? 'verify' : 'recover';
  if (!me && (pass.length < 12 || pass.length > 128))
    done('Use a new password of 12 to 128 characters.');
  const ok = await transaction(async (c) => {
    const {
      rows: [token],
    } = await c.query(
      'DELETE FROM account_tokens WHERE digest=$1 AND purpose=$2 AND expires_at>now() AND ($3::bigint IS NULL OR account_id=$3) RETURNING account_id',
      [hash(code), purpose, me?.id ?? null],
    );
    if (!token) return false;
    if (me)
      await c.query(
        'UPDATE accounts SET verified_at=now() WHERE id=$1 AND closed_at IS NULL',
        [me.id],
      );
    else {
      await c.query(
        "UPDATE accounts SET password_hash=$1 WHERE id=$2 AND role='consumer' AND closed_at IS NULL",
        [password(pass), token.account_id],
      );
      await c.query('DELETE FROM sessions WHERE account_id=$1', [
        token.account_id,
      ]);
    }
    return true;
  });
  done(
    !ok
      ? 'Code invalid or expired.'
      : me
        ? 'Email verified.'
        : 'Password changed. Sign in again.',
  );
}
export async function closeAccount(f: FormData) {
  if (!(await originOK())) throw Error('Invalid request');
  const me = await user();
  if (me?.role !== 'consumer' || f.get('confirm') !== 'on')
    throw Error('Confirmation required');
  const [a] = await query(
    "SELECT password_hash FROM accounts WHERE id=$1 AND role='consumer'",
    [me.id],
  );
  if (!a || !verify(field(f, 'password'), a.password_hash))
    done('Unable to verify password.');
  await transaction(async (c) => {
    const r = await c.query(
      "UPDATE accounts SET closed_at=now(),verified_at=NULL,email=$2,display_name='Closed account',password_hash='closed' WHERE id=$1 AND role='consumer' RETURNING id",
      [me.id, randomBytes(24).toString('hex') + '@closed.invalid'],
    );
    if (!r.rowCount) throw Error('Account unavailable');
    await c.query(
      "UPDATE submissions SET body='Removed',status='rejected',share_text=false WHERE account_id=$1",
      [me.id],
    );
    await c.query('DELETE FROM sessions WHERE account_id=$1', [me.id]);
    await c.query('DELETE FROM account_tokens WHERE account_id=$1', [me.id]);
  });
  await logout();
  done('Account closed and submissions removed.');
}
