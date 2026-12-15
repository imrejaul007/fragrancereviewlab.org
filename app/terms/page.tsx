import Link from 'next/link';
import { pageMeta } from '../../lib/metadata';
export const metadata = pageMeta(
  '/terms',
  'Use of research and review data',
  'Read about draft guidance, evidence limits, community contributions and responsible display of public review data.',
);
export default function Page() {
  return (
    <>
      <h1>Use of research and review data</h1>
      <p className="notice">
        Prelaunch usage guidelines. Formal operator and licensing terms are
        pending review.
      </p>
      <h2>Read each finding in context</h2>
      <p>
        A finding covers the named sample, time and method. A draft is
        educational material awaiting review. Neither a profile nor a score
        certifies a product, confirms regulatory approval or guarantees a
        purchase.
      </p>
      <h2>Contribute fairly</h2>
      <p>
        Describe your own experience. Disclose any connection with the business.
        Do not post confidential documents, private contact details, copied
        reviews or paid endorsements.
      </p>
      <h2>Display current results</h2>
      <p>
        Identify the exact company or product, source, date, rating scale and
        count. Keep customer feedback separate from research assessments.
        Preserve negative and positive reviews, refresh the display and remove
        withdrawn material. An absent score means unrated.
      </p>
      <p>
        The public feed does not establish permission to republish external
        reports or third-party material. Ask about additional uses before
        redistributing a dataset.
      </p>
      <Link href="/review-policy">Review policy</Link> ·{' '}
      <Link href="/open-data">Interfaces</Link> ·{' '}
      <Link href="/contact">Contact</Link>
    </>
  );
}
