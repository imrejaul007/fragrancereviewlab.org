import { pageMeta } from '../../lib/metadata';
export const metadata = pageMeta(
  '/review-policy',
  'Consumer review policy',
  'How FRL handles consumer feedback, purchase verification, sharing permission, complaints and corrections.',
);
export default function Page() {
  return (
    <>
      <h1>Consumer review policy</h1>
      <p>
        Only genuine firsthand experiences are accepted. No invented reviews,
        coordinated ratings, fake invoices, undisclosed employee endorsements or
        paid positive reviews. Reviews start pending; moderators apply the same
        rules to favorable and unfavorable feedback. Purchase verification is
        separate from account registration. Unverified experiences are labeled
        as such. Complaints and corrections are reviewed before publication;
        allegations require evidence and a fair opportunity to respond. The
        public business feed counts every published rating for the exact
        subject. Only authors who opt in share their review text through this
        feed. Embedded ratings show the profile’s affiliation and, for a product,
        the parent company’s affiliation. The lab’s Trust Index is a separate
        assessment. Do not submit
        confidential or identifying information.
      </p>
    </>
  );
}
