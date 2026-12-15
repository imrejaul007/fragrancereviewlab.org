import { pageMeta } from '../../lib/metadata';
import Link from 'next/link';
export const metadata = pageMeta(
  '/methodology',
  'Research methodology',
  'How FRL records sample custody, testing limitations, conflicts and criterion-level evidence for the Trust Index.',
);
export default function Page() {
  return (
    <>
      <h1>Research methodology</h1>
      <p>
        Proposed protocol v0.1. Not an accredited testing standard. Ratings
        require a published assessment. A missing rating makes no judgment about
        a business.
      </p>
      <article>
        <h2>Sampling and chain of custody</h2>
        <p>
          Buy through normal channels; record seller, order, batch, receipt
          date, packaging and custody. Disclose donations separately. Use coded
          samples for blind evaluation and preserve retained samples when
          feasible.
        </p>
        <h2>Testing</h2>
        <p>
          Use product-specific protocols: sensory panel and repeat measurements
          for oils; hot and cold throw for candles; compatibility and stability
          for intended applications; scope-accredited third-party analytical
          laboratories for chemical analysis. Record controls, methods,
          uncertainty, conditions and limitations. GC-MS does not alone
          establish safety or origin.
        </p>
        <h2>Evidence</h2>
        <p>
          Distinguish seller claims, reviewed documents, issuer-verified
          evidence, independent results and unresolved claims. IFRA conformity
          certificates are supplier-issued and do not substitute for safety
          assessment.
        </p>
        <h2>Trust index</h2>
        <p>
          Proposed weights: testing 20, documentation 15, identity 10,
          reputation 10, origin 10, traceability 10, service 5, listing 5,
          pricing 5, delivery 5, ethics 3, social 2. Every scored criterion
          requires a separate linked evidence record and a written rationale.
          Minimum coverage 80%; testing, documentation and identity mandatory.
          Unresolved safety concerns or conflicts block scores. Scientific
          performance and consumer ratings remain separate.
        </p>
        <h2>Review and corrections</h2>
        <p>
          Require distinct editorial approval, disclose relationships, offer a
          right of reply, preserve corrections and avoid conclusions beyond the
          evidence.
        </p>
      </article>
      <p>
        <Link href="/guides">
          Explore detailed draft testing and documentation guides
        </Link>
      </p>
    </>
  );
}
