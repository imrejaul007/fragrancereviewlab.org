import { redirect } from 'next/navigation';
import Link from 'next/link';
import { user } from '../../../lib/auth';
import { query } from '../../../lib/db';
import { guides, countryGuides } from '../../../lib/guides';
import { eligibleGuide } from '../../../lib/guide-policy.mjs';
import {
  registrationOpen,
  communityOpen,
  mailReady,
} from '../../../lib/accounts';
import { disclosures } from '../../../lib/disclosures.mjs';
import { ratingsReady } from '../../../lib/editorial';
import { visible } from '../../../lib/site.mjs';
import regions from '../../../content/country-coverage.json';
import { assessmentSnapshot, currentAssessment } from '../../../lib/assessment-policy.mjs';
import { queue, type Filters } from '../queue';
import { translations } from '../../../lib/languages';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Release checks',
  robots: { index: false, follow: false },
};
export default async function Page({ searchParams }: { searchParams: Promise<Filters> }) {
  const actor = await user();
  if (!actor || actor.role === 'consumer') redirect('/account');
  const rows = await query(
    "SELECT slug,digest,status,reviewed_at,reviewer_credit,editor_id,reviewer_id FROM guide_reviews WHERE status='approved'",
  );
  const approved = (g: { slug: string }) =>
    rows.some((r) => eligibleGuide(g, r, true));
  const [counts] = await query(`SELECT
    (SELECT count(*) FROM samples) samples,
    (SELECT count(*) FROM source_observations) observations,
    (SELECT count(*) FROM current_provider_permissions) current_permissions,
    (SELECT count(*) FROM provider_observation_status WHERE NOT permission_current) restricted_provider_observations,
    (SELECT count(*) FROM catalogue_assertions) catalogue,
    (SELECT count(*) FROM current_catalogue_assertions) confirmed_catalogue,
    (SELECT count(*) FROM lab_measurements) measurements,
    (SELECT count(*) FROM source_decisions WHERE stage='review') source_reviews,
    (SELECT count(*) FROM investigation_reports) reports,
    (SELECT count(*) FROM visible_records) published,
    (SELECT count(*) FROM records r WHERE r.status='published' AND NOT EXISTS(SELECT 1 FROM visible_records v WHERE v.id=r.id)) suppressed,
    (SELECT count(*) FROM records WHERE status='draft') drafts,
    (SELECT count(*) FROM submissions WHERE status='pending') submissions,
    (SELECT count(*) FROM accounts WHERE closed_at IS NULL AND role='editor') editors,
    (SELECT count(*) FROM accounts WHERE closed_at IS NULL AND role='reviewer') reviewers,
    (SELECT count(*) FROM assessments WHERE status='published') scores`);
  const ratings = await queue(
    '/admin/readiness', await searchParams, 'ratings', 'assessment checks',
    `SELECT r.id,r.title,${assessmentSnapshot} AS snapshot
     FROM assessments a JOIN records r ON r.id=a.company_id
     WHERE a.status='published' ORDER BY a.id DESC`,
  );
  const displayRatings = visible() && ratingsReady();
  const info = disclosures();
  const publication = process.env.PUBLICATION_ENABLED === 'true';
  const checks: [string, boolean][] = [
    ['Public display', visible()],
    ['Editor and reviewer accounts present', Number(counts.editors) > 0 && Number(counts.reviewers) > 0],
    ['New publication switch', publication],
    ['Public contact configured', !!info.contact],
    ['Mail adapter configured', mailReady()],
    ['Privacy disclosures and approval flag', info.privacy],
    ['Governance disclosures and approval flag', info.governance],
    ['New registration', registrationOpen()],
    ['Community intake', communityOpen()],
    ['New record decisions', publication && info.governance],
    ['New rating decisions', publication && ratingsReady()],
  ];
  const missing = Object.values(regions)
    .flat()
    .filter((c) => !countryGuides[c]);
  return (
    <>
      <Link href="/admin">Editorial workspace</Link>
      <h1>Release checks</h1>
      <p>
        These indicators read configuration and database state. Verify actual
        delivery, independence and source quality separately.
      </p>
      <div className="grid">
        <article>
          <h2>Configuration</h2>
          <ul>
            {checks.map(([key, on]) => (
              <li key={key}>
                {key} · <strong>{on ? 'On' : 'Off'}</strong>
              </li>
            ))}
          </ul>
        </article>
        <article>
          <h2>Evidence queue</h2>
          <p>
            {counts.samples} samples · {counts.reports} attached reports ·{' '}
            {counts.drafts} drafts · {counts.published} published records ·{' '}
            {counts.suppressed} records hidden by unavailable dependencies · {counts.scores} assessments marked published · {counts.submissions} pending
            submissions
          </p>
          <p>{counts.measurements} private measured results · <Link href="/admin/measurements">Laboratory workspace</Link></p>
          <p>{counts.catalogue} catalogue assertions · {counts.confirmed_catalogue} current scoped confirmations · <Link href="/admin/catalogue">Entity and product catalogue</Link></p>
          <p>{counts.observations} private source observations · {counts.source_reviews} initial decisions (not public findings)</p>
          <p>{counts.current_permissions} current provider permissions · {counts.restricted_provider_observations} numerical observations needing rights remediation · <Link href="/admin/providers">Review retention rights</Link></p>
          <Link href="/admin/research">Review samples</Link> · <Link href="/admin/evidence">Inspect source observations</Link>
        </article>
        <article>
          <h2>Current revision approvals</h2>
          <p>
            {guides.filter(approved).length} of {guides.length} guides ·{' '}
            {translations.filter(approved).length} of {translations.length}{' '}
            translation decisions. A translation also needs its source approved
            to appear.
          </p>
          <Link href="/admin/content">Review content</Link>
        </article>
      </div>
      <section id="ratings">
        <h2>Assessment visibility</h2>
        <p>These checks use the same evidence, scoring and disclosure rules as the public feeds. Account roles alone cannot establish independence.</p>
        {ratings.nav}
        {!ratings.items.length && <p>No assessments on this page.</p>}
        <ul>
          {ratings.items.map(row => (
            <li key={row.id}>
              {row.title} · {currentAssessment(row.snapshot)
                ? displayRatings ? 'Visible' : 'Withheld by release controls'
                : 'Withheld pending evidence or conflict review'}
            </li>
          ))}
        </ul>
        <Link href="/admin/research#assessments">Open assessment review</Link>
      </section>
      <details>
        <summary>{missing.length} markets without a dedicated draft</summary>
        <p>{missing.join(' · ')}</p>
      </details>
      <p>
        <Link href="/governance">Public disclosures</Link> ·{' '}
        <Link href="/privacy">Privacy</Link> ·{' '}
        <Link href="/contact">Contact options</Link>
      </p>
    </>
  );
}
