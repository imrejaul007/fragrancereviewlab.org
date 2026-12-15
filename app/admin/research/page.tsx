import { queue, type Filters } from '../queue';
import { redirect } from 'next/navigation';
import { user } from '../../../lib/auth';
import { query } from '../../../lib/db';
import { weights } from '../../../lib/scoring.mjs';
import {
  addInvestigation,
  addSample,
  addCustody,
  proposeScore,
  reviewScore,
} from './actions';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Research operations',
  robots: { index: false, follow: false },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Filters>;
}) {
  const me = await user();
  if (!me || me.role === 'consumer') redirect('/account');
  const p = await searchParams;
  const path = '/admin/research';
  const { items: drafts, nav: reportNav } = await queue(
    path,
    p,
    'reports',
    'reports',
    "SELECT id,title,kind FROM records WHERE author_id=$1 AND status='draft' AND kind IN ('test','product') AND NOT EXISTS(SELECT 1 FROM investigation_reports i WHERE i.record_id=records.id) ORDER BY id DESC",
    [me.id],
  );
  const { items: samples, nav: sampleNav } = await queue(
    path,
    p,
    'samples',
    'samples',
    'SELECT s.id,s.sample_code,s.batch,s.acquisition,s.acquired_on,r.title FROM samples s JOIN records r ON r.id=s.product_id ORDER BY s.id DESC',
  );
  const events = await query(
    'SELECT sample_id,event,occurred_at FROM custody_events WHERE sample_id=ANY($1::bigint[]) ORDER BY occurred_at DESC,id DESC',
    [samples.map((r) => r.id)],
  );
  const { items: companies, nav: companyNav } = await queue(
    path,
    p,
    'companies',
    'companies',
    "SELECT id,title,affiliation FROM records WHERE kind='company' AND status='published' ORDER BY title,id",
  );
  const { items: products, nav: productNav } = await queue(
    path,
    p,
    'products',
    'products',
    "SELECT id,title FROM records WHERE kind='product' AND status<>'withdrawn' ORDER BY title,id",
  );
  const { items: evidence, nav: evidenceNav } = await queue(
    path,
    p,
    'evidence',
    'linked sources',
    `SELECT id,title,parent_id FROM visible_records WHERE status='published' AND kind IN ('test','document','research') AND parent_id IS NOT NULL AND EXISTS (SELECT 1 FROM jsonb_array_elements(evidence) item WHERE item->>'status' IN ('independent','issuer-verified')) ORDER BY id DESC`,
  );
  const { items: assessments, nav: assessmentNav } = await queue(
    path,
    p,
    'assessments',
    'assessments',
    "SELECT a.*,r.title FROM assessments a JOIN records r ON r.id=a.company_id WHERE a.status='draft' ORDER BY a.id DESC",
  );
  return (
    <>
      <h1>Research operations</h1>
      <p>
        <a href="/admin">Back to editorial workspace</a>
      </p>
      {p.message && <p role="status">{p.message}</p>}
      {me.role === 'editor' && (
        <>
          <h2 id="products">Register a purchased or donated sample</h2>
          {productNav}
          <form action={addSample}>
            <label>
              Product
              <select name="product" required>
                <option value="">Select</option>
                {products.map((r) => (
                  <option value={r.id} key={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sample code
              <input name="code" required />
            </label>
            <label>
              Batch
              <input name="batch" required maxLength={120} />
            </label>
            <label>
              Private proof reference (opaque case code only, no personal data
              or links)
              <input
                name="proof"
                required
                pattern="[A-Za-z0-9_\-]{6,64}"
                maxLength={64}
              />
            </label>
            <label>
              Acquisition
              <select name="acquisition">
                {[
                  'retail_purchase',
                  'wholesale_purchase',
                  'donated',
                  'other',
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Acquisition date
              <input type="date" name="date" required />
            </label>
            <button>Register sample</button>
          </form>
          <h2 id="samples">Append custody event</h2>
          {sampleNav}
          <form action={addCustody}>
            <label>
              Sample
              <select name="sample" required>
                <option value="">Select</option>
                {samples.map((r) => (
                  <option value={r.id} key={r.id}>
                    {r.sample_code}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Event (location, handoff, seal and condition; no private details)
              <textarea name="event" required minLength={10} />
            </label>
            <button>Record event</button>
          </form>
          <h2 id="reports">Attach a sample report to a draft</h2>
          <p>
            For a product, use its own sample. For a laboratory report, use a
            published product from the same company and set the company as the
            report’s parent. Use a new draft if the original is rejected.
          </p>
          {reportNav}
          <form action={addInvestigation}>
            <label>
              Your draft
              <select name="record" required>
                <option value="">Choose a draft</option>
                {drafts.map((r) => (
                  <option value={r.id} key={r.id}>
                    {r.kind} · {r.title} (#{r.id})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sample
              <select name="sample" required>
                <option value="">Choose a sample</option>
                {samples.map((s) => (
                  <option value={s.id} key={s.id}>
                    {s.sample_code} · {s.title} · {s.batch}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Public product code
              <input name="sku" required maxLength={120} />
            </label>
            <label>
              Testing provider or panel
              <input name="provider" required minLength={2} maxLength={160} />
            </label>
            <label>
              Evaluation date
              <input type="date" name="date" required />
            </label>
            <label>
              Method, controls and conditions
              <textarea
                name="method"
                required
                minLength={30}
                maxLength={2000}
              />
            </label>
            <label>
              Observed results and measurements
              <textarea
                name="observations"
                required
                minLength={30}
                maxLength={3000}
              />
            </label>
            <label>
              Limits and uncertainty
              <textarea
                name="limitations"
                required
                minLength={20}
                maxLength={1500}
              />
            </label>
            <label>
              Funding and sample selection
              <textarea
                name="funding"
                required
                minLength={10}
                maxLength={500}
              />
            </label>
            <label>
              <span>
                <input type="checkbox" name="redacted" required /> I checked the
                report and batch for confidential information. These fields may
                be made public.
              </span>
            </label>
            <button>Attach for review</button>
          </form>
          <h2 id="companies">Propose company credibility assessment</h2>
          {companyNav}
          <p>
            Only linked published evidence is eligible. Unknown criteria must
            remain blank. Editors must not infer verification from a URL alone.
          </p>
          <h3 id="evidence">Linked evidence</h3>
          {evidenceNav}
          <p className="muted">
            {evidence
              .map(
                (r) => r.id + ': ' + r.title + ' (parent ' + r.parent_id + ')',
              )
              .join(' · ') || 'No eligible evidence yet.'}
          </p>
          <form action={proposeScore}>
            <label>
              Company
              <select name="company" required>
                <option value="">Select</option>
                {companies.map((r) => (
                  <option key={r.id} value={r.id}>
                    #{r.id} · {r.title} — {r.affiliation}
                  </option>
                ))}
              </select>
            </label>
            <p>Testing requires a published test linked to a documented sample. Documentation requires a document. Cite a separate verified source for each criterion.</p>
            {Object.entries(weights).map(([k, w]) => (
              <div className="panel" key={k}>
                <strong>
                  {k} ({w}%)
                </strong>
                <label>
                  Evidence-based score (0–100)
                  <input type="number" name={k + '-score'} min={0} max={100} />
                </label>
                <label>
                  Linked evidence record ID
                  <input name={k + '-evidence'} />
                </label>
                <label>
                  Public rationale and source passage for {k}
                  <textarea name={k + '-reason'} maxLength={500} />
                </label>
              </div>
            ))}
            <label>
              <span>
                <input
                  style={{ width: 'auto' }}
                  type="checkbox"
                  name="conflict"
                />{' '}
                Conflict requires independent resolution
              </span>
            </label>
            <label>
              <span>
                <input
                  style={{ width: 'auto' }}
                  type="checkbox"
                  name="safety"
                />{' '}
                Unresolved serious safety concern
              </span>
            </label>
            <button>Submit assessment draft</button>
          </form>
        </>
      )}
      <h2 id={me.role === 'editor' ? undefined : 'samples'}>Sample register</h2>
      {me.role !== 'editor' && sampleNav}
      {samples.map((r) => (
        <article key={r.id}>
          <h3>
            {r.sample_code} — {r.title}
          </h3>
          <p>
            {r.acquisition} · {String(r.acquired_on).slice(0, 15)} · batch{' '}
            {r.batch || 'unknown'}
          </p>
          <ul>
            {events
              .filter((e) => String(e.sample_id) === String(r.id))
              .map((e, i) => (
                <li key={i}>
                  {new Date(e.occurred_at).toISOString()} — {e.event}
                </li>
              ))}
          </ul>
        </article>
      ))}
      <h2 id="assessments">Assessment review queue</h2>
      {assessmentNav}
      {assessments.map((r) => (
        <article key={r.id}>
          <h3>{r.title}</h3>
          <p>
            Proposed score: {r.score ?? 'Not rated'} · coverage {r.coverage}% ·{' '}
            {r.result_status}
          </p>
          <pre>{JSON.stringify(r.criteria, null, 2)}</pre>
          {me.role === 'reviewer' && String(me.id) !== String(r.author_id) && (
            <form action={reviewScore}>
              <input type="hidden" name="assessment" value={r.id} />
              <label>
                <input type="checkbox" name="independent" /> I checked each
                source passage, exclusions and public rationale independently.
              </label>
              <button name="decision" value="publish">
                Approve assessment
              </button>
              <button name="decision" value="reject">
                Reject assessment
              </button>
            </form>
          )}
        </article>
      ))}
    </>
  );
}
