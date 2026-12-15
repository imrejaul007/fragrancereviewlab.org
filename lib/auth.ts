import {
  randomBytes,
  createHash,
  createHmac,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { query } from './db';
export function hash(v: string) {
  return createHash('sha256').update(v).digest('hex');
}
export function password(v: string) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(v, salt, 64).toString('hex');
}
export function verify(v: string, h: string) {
  const [salt, key] = h.split(':');
  if (!salt || !key || key.length !== 128) return false;
  return timingSafeEqual(Buffer.from(key, 'hex'), scryptSync(v, salt, 64));
}
export async function user() {
  const t = (await cookies()).get('frl_session')?.value;
  if (!t) return null;
  return (
    (
      await query(
        'SELECT a.id,a.display_name,a.role,a.verified_at FROM accounts a JOIN sessions s ON s.account_id=a.id WHERE s.token_hash=$1 AND s.expires_at>now() AND a.closed_at IS NULL',
        [hash(t)],
      )
    )[0] ?? null
  );
}
export async function login(id: string) {
  const token = randomBytes(32).toString('hex');
  await query(
    "INSERT INTO sessions(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval '7 days')",
    [hash(token), id],
  );
  (await cookies()).set('frl_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 604800,
  });
}
export async function logout() {
  const c = await cookies();
  const t = c.get('frl_session')?.value;
  if (t) await query('DELETE FROM sessions WHERE token_hash=$1', [hash(t)]);
  c.delete('frl_session');
}
export async function throttle(scope: string, identity: string, max: number) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw Error('SESSION_SECRET required');
  const key = createHmac('sha256', secret)
    .update(scope + ':' + identity)
    .digest('hex');
  const [r] = await query(
    "INSERT INTO throttles(key,count,expires_at) VALUES($1,1,now()+interval '1 hour') ON CONFLICT(key) DO UPDATE SET count=CASE WHEN throttles.expires_at<now() THEN 1 ELSE throttles.count+1 END,expires_at=CASE WHEN throttles.expires_at<now() THEN now()+interval '1 hour' ELSE throttles.expires_at END RETURNING count",
    [key],
  );
  return r.count <= max;
}
export async function originOK() {
  const h = await headers();
  const expected = process.env.PUBLIC_ORIGIN;
  if (!expected) return false;
  return h.get('origin') === new URL(expected).origin;
}
