import { queue, type Filters } from '../queue';
import { impactQuery, linkedPublications } from '../../../lib/editorial';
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
  searchParams: Promise<Filters>;
}) {
  const me = await user();
  if (me?.role !== 'reviewer') redirect('/account');
  const p = await searchParams;
  const q = typeof p.q === 'string' ? p.q.trim().slice(0, 100) : '';
  const directory = await queue(
    '/admin/decisions',
    p,
    'directory',
    'published records',
    `SELECT id,title,slug,kind,parent_id FROM records WHERE status='published' AND ($1='' OR id::text=$1 OR strpos(lower(title || ' ' || slug),lower($1))>0) ORDER BY id DESC`,
    [q],
  );
  const id = /^[1-9]\d{0,17}$/.test(p.id ?? '') ? p.id : null;
  const [r] = id
    ? await query(
        "SELECT id,title,summary,body,updated_at::text AS version FROM records WHERE id=$1 AND status='published'",
        [id],
      )
    : [];
  const linked = r
    ? await queue('/admin/decisions', p, 'linked', 'linked publications', linkedPublications, [r.id])
    : { items: [], nav: null };
  const [impact] = r ? await query(impactQuery, [r.id]) : [];
  const replies = r
    ? await queue(
        '/admin/decisions',
        p,
        'replies',
        'responses',
        "SELECT id,kind,body,purchase_status FROM submissions WHERE record_id=$1 AND status='published' ORDER BY id DESC",
        [r.id],
      )
    : { items: [], nav: null };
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
      <h2 id="directory">Find a published record</h2>
      <form>
        <label>
          Title, slug or ID
          <input name="q" defaultValue={q} maxLength={100} />
        </label>
        <button>Search published records</button>
      </form>
      {directory.nav}
      <ul>
        {directory.items.map((row) => (
          <li key={row.id}>
            <a
              href={
                '/admin/decisions?id=' +
                row.id +
                '&q=' +
                encodeURIComponent(q) +
                '&directory=' +
                encodeURIComponent(p.directory || '1') +
                '#inspect'
              }
            >
              #{row.id} · {row.kind} · {row.title}
            </a>
            {row.parent_id && <> · Parent #{row.parent_id}</>}
          </li>
        ))}
      </ul>
      {!directory.items.length && <p>No matching records.</p>}
      {id && !r && <p>Record unavailable or withdrawn.</p>}
      {r && (
        <>
          <h2 id="inspect">
            {r.title} · #{r.id}
          </h2>
          {!!impact?.total && (
            <section id="linked">
              <h3>Review linked publications first</h3>
              <p>Withdrawing this record will hide {impact.total} linked publications. Review each before deciding, including any alerts. Their editorial decisions will stay on file.</p>
              {linked.nav}
              <ul>
                {linked.items.map(item => (
                  <li key={item.id}>
                    <a href={'/admin/decisions?id=' + item.id + '#inspect'}>{item.kind} · {item.title}</a>
                  </li>
                ))}
              </ul>
            </section>
          )}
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
            {!!impact?.total && (
              <label>
                <input type="checkbox" name="impact" value={impact.revision} />
                For withdrawal only, I reviewed the impact on all {impact.total} linked publications and approve hiding them from public channels.
              </label>
            )}
            <button name="action" value="withdraw">
              Withdraw record
            </button>
          </form>
          <h2 id="replies">Published submissions</h2>
          {replies.nav}
          {replies.items.map((s) => (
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
