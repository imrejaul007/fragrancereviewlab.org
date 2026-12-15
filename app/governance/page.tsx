import { disclosures } from '../../lib/disclosures.mjs';
export const dynamic = 'force-dynamic';
import { pageMeta } from '../../lib/metadata';
export const metadata = pageMeta(
  '/governance',
  'Governance and funding',
  'Review the current status of Fragrance Review Lab, its commercial connections, funding disclosures and proposed independent oversight.',
);
export default function Page() {
  const info = disclosures();
  return (
    <>
      <h1>Governance and funding</h1>
      <article>
        <h2>Current status</h2>
        <p>
          Fragrance Review Lab is an initiative in formation. Legal nonprofit
          registration, external trustees, qualified laboratory partners and
          editorial independence have not yet been verified. The project
          originates from a founder involved in commercial fragrance businesses;
          a complete ownership and funding register must be published before
          independent ratings are released.
        </p>
        <h2>Public disclosures</h2>
        <dl>
          {[
            ['Operator', info.operator],
            ['Jurisdiction', info.jurisdiction],
            ['Ownership and commercial interests', info.ownership],
            ['Funding and contributions', info.funding],
            ['Review panel and recusals', info.panel],
          ].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v || 'Pending confirmation'}</dd>
            </div>
          ))}
        </dl>
        <h2>Proposed safeguards</h2>
        <p>
          Independent trustees, separate finances, public conflict register,
          recusal for affiliated and competing businesses, independent testing
          procurement, documented editorial approvals, right of reply and dated
          corrections. No paid rankings, review removal or guaranteed positive
          coverage.
        </p>
        <h2>Publication gate</h2>
        <p>
          Public findings are disabled by default until governance, privacy and
          research controls have been approved. Software role separation alone
          does not establish institutional independence.
        </p>
      </article>
    </>
  );
}
