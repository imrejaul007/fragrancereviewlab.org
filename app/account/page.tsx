import { mailReady, registrationOpen } from '../../lib/accounts';
import { redeem, sendCode, closeAccount } from './lifecycle';
import Link from 'next/link';
import { user } from '../../lib/auth';
import { query } from '../../lib/db';
import { authenticate, signout, stopSharing } from '../actions';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Account',
  robots: { index: false, follow: false },
};
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const me = await user();
  const shared = me
    ? await query(
        "SELECT s.id,r.title,s.created_at FROM submissions s JOIN records r ON r.id=s.record_id WHERE s.account_id=$1 AND s.share_text AND s.kind='review' AND s.status IN ('pending','published') ORDER BY s.id DESC",
        [me.id],
      )
    : [];
  return (
    <>
      <h1>Your account</h1>
      {(await searchParams).message && (
        <p role="status">{(await searchParams).message}</p>
      )}
      {me ? (
        <>
          <p>Signed in as {me.display_name}.</p>
          {me.role !== 'consumer' && (
            <Link href="/admin">Editorial workspace</Link>
          )}
          <p><Link href="/account/submissions">Track your reviews, replies, corrections and complaint cases</Link></p>
          <h2>Review text sharing</h2>
          <p>
            Stopping sharing removes your text from future API and widget
            responses. Your review remains on this portal and its rating still
            counts. Copies already saved elsewhere may remain.
          </p>
          {shared.length ? (
            shared.map((r) => (
              <article key={r.id}>
                <strong>{r.title}</strong> ·{' '}
                {new Date(r.created_at).toISOString().slice(0, 10)}
                <form action={stopSharing}>
                  <input type="hidden" name="id" value={r.id} />
                  <button>Stop sharing this review text</button>
                </form>
              </article>
            ))
          ) : (
            <p>No shared review text.</p>
          )}
          {me.role === 'consumer' && (
            <details>
              <summary>Close account</summary>
              <form action={closeAccount}>
                <label>
                  Current password
                  <input name="password" type="password" required />
                </label>
                <label>
                  <input type="checkbox" name="confirm" required /> Permanently
                  remove my submissions, email and display name. This cannot
                  remove copies already downloaded by others.
                </label>
                <button>Close my account</button>
              </form>
            </details>
          )}
          <form action={signout}>
            <button>Sign out</button>
          </form>
        </>
      ) : (
        <form action={authenticate}>
          <label>
            Action
            <select name="mode">
              <option value="login">Sign in</option>
              {registrationOpen() && (
                <option value="register">Create account</option>
              )}
            </select>
          </label>
          {registrationOpen() && (
            <label>
              Display name (registration only)
              <input name="name" maxLength={80} />
            </label>
          )}
          <label>
            Email
            <input name="email" type="email" required maxLength={254} />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              minLength={12}
              maxLength={128}
              required
            />
          </label>
          <p className="muted">
            {registrationOpen()
              ? 'Verify your email before submitting reviews.'
              : 'Registration is closed.'}{' '}
            Do not include private documents in reviews.{' '}
            <Link href="/privacy">Privacy policy</Link>
          </p>
          <button>Continue</button>
        </form>
      )}
      {mailReady() && (!me || !me.verified_at) && (
        <details>
          <summary>{me ? 'Verify email' : 'Recover consumer account'}</summary>
          <form action={sendCode}>
            <input
              type="hidden"
              name="purpose"
              value={me ? 'verify' : 'recover'}
            />
            {!me && (
              <label>
                Verified email
                <input type="email" name="email" required />
              </label>
            )}
            <button>Send code</button>
          </form>
          <form action={redeem}>
            <label>
              Single-use code
              <input name="code" required />
            </label>
            {!me && (
              <label>
                New password
                <input
                  type="password"
                  name="password"
                  minLength={12}
                  maxLength={128}
                  required
                />
              </label>
            )}
            <button>{me ? 'Verify' : 'Change password'}</button>
          </form>
        </details>
      )}
    </>
  );
}
