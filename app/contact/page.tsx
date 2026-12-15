import Link from 'next/link';
import { contact, communityOpen } from '../../lib/accounts';
import { pageMeta } from '../../lib/metadata';
export const dynamic = 'force-dynamic';
export const metadata = pageMeta(
  '/contact',
  'Contact, replies and corrections',
  'How to report an error, request a review of a decision, reply on behalf of a company or raise a privacy concern.',
);
export default function Contact() {
  const email = contact();
  return (
    <>
      <h1>Contact, replies and corrections</h1>
      <p>
        Identify the public page and the specific passage in question. Give the
        date and a short explanation of what should change. For an appeal,
        include the earlier decision and the evidence you believe was missed.
      </p>
      <div className="notice">
        {communityOpen() ? (
          <>
            For feedback on a published record,{' '}
            <Link href="/account">sign in</Link>, return to its page and choose
            the appropriate submission type. Moderators check company
            representatives separately.
          </>
        ) : (
          'Public submissions on record pages are currently closed.'
        )}
      </div>
      <h2>Contact the project</h2>
      {email ? (
        <>
          <p>
            Write to <a href={'mailto:' + email}>{email}</a> or choose a topic
            to prepare an email in your mail app. Nothing is sent automatically.
          </p>
          <div className="inline">
            {[
              'Correction',
              'Company reply',
              'Editorial appeal',
              'Accessibility',
              'Privacy request',
              'Widget support',
            ].map((topic) => (
              <a
                className="button"
                href={
                  'mailto:' +
                  email +
                  '?subject=' +
                  encodeURIComponent('FRL — ' + topic)
                }
                key={topic}
              >
                {topic}
              </a>
            ))}
          </div>
        </>
      ) : (
        <p>
          A public contact address has not yet been confirmed. This page does
          not collect messages. Keep a copy of your request until a channel is
          available.
        </p>
      )}
      <p>
        Do not send identity documents, receipts, payment information, private
        reports or passwords. Ask for an appropriate private channel if
        verification is necessary.
      </p>
      <h2>How corrections work</h2>
      <p>
        A reviewer checks the claim and its supporting material. A correction
        should show what changed and when. If the evidence no longer supports
        the finding, the finding can be withdrawn and dependent scores retired.
      </p>
      <Link href="/review-policy">Review policy</Link> ·{' '}
      <Link href="/privacy">Privacy and account closure</Link>
    </>
  );
}
