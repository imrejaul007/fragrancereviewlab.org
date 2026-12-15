import { disclosures } from '../../lib/disclosures.mjs';
import { contact } from '../../lib/accounts';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Account privacy and deletion',
  robots: { index: false, follow: true },
  alternates: { canonical: '/privacy' },
};
export default function Page() {
  const info = disclosures();
  return (
    <>
      <h1>Account privacy and deletion</h1>
      <p>
        {info.privacy
          ? 'Account and community privacy notice'
          : 'Prelaunch notice. Public registration and submissions require a reviewed privacy process.'}
      </p>
      <h2>Controller and retention</h2>
      <p>
        {info.operator || 'Operator pending confirmation'} ·{' '}
        {info.jurisdiction || 'Jurisdiction pending confirmation'}
      </p>
      <p>
        {info.retention ||
          'Retention periods and backup deletion procedures are pending confirmation.'}
      </p>
      <p>
        Signed-in sessions use an HTTP-only cookie with a seven-day lifetime.
        Sign out to end your current session.
      </p>
      <h2>Optional analytics</h2>
      <p>
        If you opt in, your device remembers the choice. We count daily page
        sections, searches, empty results, comparison visits, external source
        clicks and review form attempts. The metrics table contains no search
        strings, account IDs or visitor identifiers. Uncheck the option to stop
        future counts.
      </p>
      <h2>Information collected</h2>
      <p>
        Accounts use an email, display name, password hash and session hashes.
        Verification and recovery codes expire after 15 minutes. The configured
        mail service receives the address, purpose and code. Never include
        private documents or identifying details in public submissions.
      </p>
      <h2>Publication and sharing</h2>
      <p>
        Published comments display your profile name. All published ratings
        count in the business feed. Optional text sharing includes rating,
        purchase status and submission date without account details. Stop future
        text sharing in your account. Outside copies may persist.
      </p>
      <h2>Account closure</h2>
      <p>
        Closing a consumer account removes the display name and email, replaces
        the password hash, removes submission text and excludes the submissions
        from public ratings. Staff decisions, anonymized relational records and
        historical backups may remain.
      </p>
      {contact() && (
        <a href={'mailto:' + contact()}>Contact the privacy team</a>
      )}
    </>
  );
}
