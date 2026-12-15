import { user } from '../../../lib/auth';
import { query } from '../../../lib/db';
import { redirect } from 'next/navigation';
import { change, proof, recuse } from './actions';
export const metadata = {
  title: 'Publication decisions',
  robots: { index: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; done?: string }>;
}) {
  const me = await user();
  if (me?.role !== 'reviewer') redirect('/account');
  const p = await searchParams;
  const id = /^[1-9]\d{0,17}$/.test(p.id ?? '') ? p.id : null;
  const [r] = id
    ? await query(
        "SELECT id,title,summary,body,updated_at::text AS version FROM records WHERE id=$1 AND status='published'",
        [id],
      )
    : [];
  const items = r
    ? await query(
        "SELECT id,kind,body,purchase_status FROM submissions WHERE record_id=$1 AND status='published' ORDER BY id DESC",
        [r.id],
      )
    : [];
  return (
    <>
      <h1>Publication decisions</h1>
      <a href="/admin">Editorial workspace</a>
      {p.done && <p role="status">Decision saved.</p>}
      <form>
        <label>
          Published record ID
          <input name="id" required defaultValue={id ?? ''} />
        </label>
        <button>Inspect</button>
      </form>
      {r && (
        <>
          <h2>{r.title}</h2>
          <form action={change}>
            <input type="hidden" name="record" value={r.id} />
            <input type="hidden" name="version" value={r.version} />
            <label>
              Corrected title
              <input name="title" maxLength={180} defaultValue={r.title} />
            </label>
            <label>
              Corrected summary
              <textarea
                name="summary"
                maxLength={500}
                defaultValue={r.summary}
              />
            </label>
            <label>
              Corrected body
              <textarea name="body" maxLength={20000} defaultValue={r.body} />
            </label>
            <label>
              Public reason, without personal information
              <textarea name="note" maxLength={500} minLength={20} required />
            </label>
            <label>
              <input type="checkbox" name="checked" required />I independently
              checked this change and have no conflict. Associated assessments
              will be superseded.
            </label>
            <button name="action" value="correct">
              Publish correction
            </button>
            <button name="action" value="withdraw">
              Withdraw record
            </button>
          </form>
          {items.map((s) => (
            <article key={s.id}>
              <h3>
                {s.kind} · {s.purchase_status}
              </h3>
              <p>{s.body}</p>
              <form action={proof}>
                <input type="hidden" name="submission" value={s.id} />
                <label>
                  Private case reference only, no receipts or names
                  <input
                    required
                    name="reference"
                    pattern="[a-zA-Z0-9_\-]{6,64}"
                  />
                </label>
                {s.kind === 'review' && (
                  <>
                    <button name="decision" value="verify">
                      Confirm proof checked
                    </button>
                    <button name="decision" value="revoke">
                      Revoke purchase verification
                    </button>
                  </>
                )}
                <button name="decision" value="remove">
                  Remove from publication
                </button>
              </form>
            </article>
          ))}
        </>
      )}
      <h2>Conflict disclosure</h2>
      <form action={recuse}>
        <label>
          Company record ID
          <input required name="company" />
        </label>
        <button>Recuse myself from this company</button>
      </form>
    </>
  );
}
