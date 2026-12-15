'use server';
import { attachReport } from '../../../lib/investigations';
function validDate(date: string) {
  const d = new Date(date + 'T00:00:00Z');
  return (
    Number.isFinite(d.valueOf()) &&
    d.toISOString().slice(0, 10) === date &&
    d.valueOf() <= Date.now()
  );
}
import { redirect } from 'next/navigation';
import { user, originOK } from '../../../lib/auth';
import { query, transaction } from '../../../lib/db';
import { eligible, ratingsReady } from '../../../lib/editorial';
import { score, weights } from '../../../lib/scoring.mjs';
const val = (f: FormData, k: string, max = 500) =>
  String(f.get(k) ?? '')
    .trim()
    .slice(0, max);
function done(message: string): never {
  redirect('/admin/research?message=' + encodeURIComponent(message));
}
async function actor(role: string) {
  if (!(await originOK())) throw Error('Invalid origin');
  const me = await user();
  if (me?.role !== role) throw Error('Forbidden');
  return me;
}
function id(f: FormData, k: string) {
  const v = val(f, k, 18);
  if (!/^\d{1,18}$/.test(v)) throw Error('Invalid ID');
  return v;
}
export async function addSample(f: FormData) {
  const me = await actor('editor');
  const product = id(f, 'product'),
    code = val(f, 'code', 80),
    batch = val(f, 'batch', 120),
    proof = val(f, 'proof', 64),
    acq = val(f, 'acquisition', 30),
    date = val(f, 'date', 10);
  if (
    !/^[A-Za-z0-9_-]{3,80}$/.test(code) ||
    !['retail_purchase', 'wholesale_purchase', 'donated', 'other'].includes(
      acq,
    ) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !validDate(date) ||
    !batch ||
    !/^[A-Za-z0-9_-]{6,64}$/.test(proof)
  )
    done('Invalid sample details.');
  await transaction(async (c) => {
    const r = await c.query(
      "INSERT INTO samples(product_id,sample_code,batch,acquisition,acquired_on,custodian_id,private_reference) SELECT id,$2,$3,$4,$5,$6,$7 FROM records WHERE id=$1 AND kind='product' AND status<>'withdrawn' RETURNING id",
      [product, code, batch, acq, date, me.id, proof],
    );
    if (!r.rowCount) throw Error('Product not found');
    await c.query(
      "INSERT INTO custody_events(sample_id,actor_id,event) VALUES($1,$2,'Sample registered')",
      [r.rows[0].id, me.id],
    );
  });
  done('Sample and initial custody event saved.');
}
export async function addCustody(f: FormData) {
  const me = await actor('editor');
  const sample = id(f, 'sample'),
    event = val(f, 'event', 2000);
  if (event.length < 10) done('Describe the custody event.');
  const r = await query(
    'INSERT INTO custody_events(sample_id,actor_id,event) SELECT id,$2,$3 FROM samples WHERE id=$1 RETURNING id',
    [sample, me.id, event],
  );
  if (!r.length) done('Sample not found.');
  done('Custody event appended.');
}
export async function proposeScore(f: FormData) {
  const me = await actor('editor');
  const company = id(f, 'company');
  const [target] = await query(
    "SELECT id,affiliation FROM records WHERE id=$1 AND kind='company' AND status='published'",
    [company],
  );
  if (!target) done('Published company required.');
  const criteria: Record<
    string,
    { score: number; evidenceId: string; verified: boolean; rationale: string }
  > = {};
  for (const k of Object.keys(weights)) {
    const raw = val(f, k + '-score', 5),
      ev = val(f, k + '-evidence', 18);
    if (!raw && !ev) continue;
    if (
      !raw ||
      !/^\d{1,18}$/.test(ev) ||
      !Number.isInteger(Number(raw)) ||
      Number(raw) < 0 ||
      Number(raw) > 100
    )
      done('Invalid criterion: ' + k);
    const rationale = val(f, k + '-reason', 500);
    if (
      rationale.length < 30 ||
      Object.values(criteria).some((x) => x.evidenceId === String(BigInt(ev)))
    )
      done(
        'Provide a separate evidence record and a public rationale for each criterion.',
      );
    const [source] = await query(
      "SELECT id FROM visible_records WHERE id=$1 AND parent_id=$2 AND status='published' AND kind IN ('test','document','research') AND EXISTS (SELECT 1 FROM jsonb_array_elements(evidence) e WHERE e->>'status' IN ('independent','issuer-verified'))",
      [ev, company],
    );
    if (!source)
      done('Criterion requires a published, linked evidence record: ' + k);
    criteria[k] = {
      score: Number(raw),
      evidenceId: String(BigInt(ev)),
      verified: true,
      rationale,
    };
  }
  const conflicts =
    f.get('conflict') === 'on' ||
    target.affiliation !== 'No known conflict (reviewed)';
  const safetyConcern = f.get('safety') === 'on';
  const result = score(criteria, { conflict: conflicts, safetyConcern });
  await query(
    'INSERT INTO assessments(company_id,author_id,criteria,coverage,score,result_status,conflicts,safety_concern) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',
    [
      company,
      me.id,
      JSON.stringify(criteria),
      result.coverage,
      result.score,
      result.status,
      conflicts,
      safetyConcern,
    ],
  );
  done('Assessment draft saved for separate review.');
}
export async function reviewScore(f: FormData) {
  const me = await actor('reviewer');
  const assessment = id(f, 'assessment'),
    decision = val(f, 'decision', 20);
  if (!['publish', 'reject'].includes(decision))
    throw Error('Invalid decision');
  if (
    decision === 'publish' &&
    (!ratingsReady() ||
      process.env.PUBLICATION_ENABLED !== 'true' ||
      f.get('independent') !== 'on')
  )
    done('Publication disabled.');
  await transaction(async (c) => {
    const r = await c.query(
      "SELECT * FROM assessments WHERE id=$1 AND author_id<>$2 AND status='draft' FOR UPDATE",
      [assessment, me.id],
    );
    if (!r.rowCount) throw Error('No eligible draft');
    const row = r.rows[0];
    if (decision === 'publish') {
      await eligible(c, me.id, row.company_id);
      const company = await c.query(
        "SELECT affiliation FROM records WHERE id=$1 AND status='published' AND kind='company' FOR UPDATE",
        [row.company_id],
      );
      if (company.rows[0]?.affiliation !== 'No known conflict (reviewed)')
        throw Error('Unresolved conflict');
      const check = score(row.criteria, {
        conflict: row.conflicts,
        safetyConcern: row.safety_concern,
      });
      if (
        check.status !== 'rated' ||
        check.coverage !== row.coverage ||
        check.score !== row.score
      )
        throw Error('Reassess evidence before publication');
      for (const v of Object.values(row.criteria) as { evidenceId: string }[]) {
        const e = await c.query(
          "SELECT id FROM visible_records WHERE id=$1 AND parent_id=$2 AND status='published' AND kind IN ('test','document','research') AND EXISTS (SELECT 1 FROM jsonb_array_elements(evidence) item WHERE item->>'status' IN ('independent','issuer-verified')) AND updated_at<=$3 FOR SHARE",
          [v.evidenceId, row.company_id, row.created_at],
        );
        if (!e.rowCount) throw Error('Evidence is no longer eligible');
      }
      await c.query('UPDATE records SET updated_at=now() WHERE id=$1', [
        row.company_id,
      ]);
      await c.query(
        "UPDATE assessments SET status='superseded' WHERE company_id=$1 AND status='published'",
        [row.company_id],
      );
    }
    await c.query(
      "UPDATE assessments SET status=$1,reviewer_id=$2,published_at=CASE WHEN $1='published' THEN now() ELSE NULL END WHERE id=$3",
      [decision === 'publish' ? 'published' : 'rejected', me.id, assessment],
    );
    await c.query(
      'INSERT INTO audit_events(actor_id,action,subject) VALUES($1,$2,$3)',
      [me.id, decision, 'assessment:' + assessment],
    );
  });
  done('Assessment decision recorded.');
}

export async function addInvestigation(f: FormData) {
  const me = await actor('editor');
  const data = {
    record: id(f, 'record'),
    sample: id(f, 'sample'),
    sku: val(f, 'sku', 120),
    provider: val(f, 'provider', 160),
    method: val(f, 'method', 2000),
    observations: val(f, 'observations', 3000),
    limitations: val(f, 'limitations', 1500),
    funding: val(f, 'funding', 500),
    date: val(f, 'date', 10),
  };
  if (
    !data.sku ||
    data.provider.length < 2 ||
    data.method.length < 30 ||
    data.observations.length < 30 ||
    data.limitations.length < 20 ||
    data.funding.length < 10 ||
    !validDate(data.date) ||
    f.get('redacted') !== 'on'
  )
    done('Complete the report and check the public fields.');
  const saved = await transaction((c) => attachReport(c, me.id, data));
  done(
    saved
      ? 'Report attached. Separate review is required.'
      : 'Check sample, batch, acquisition date, draft owner, prior attachment and parent company.',
  );
}
