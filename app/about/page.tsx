import Link from 'next/link';
import { pageMeta, publisher, jsonLd } from '../../lib/metadata';
import { absolute } from '../../lib/site.mjs';
import { contact } from '../../lib/accounts';

export const dynamic = 'force-dynamic';
export const metadata = pageMeta(
  '/about',
  'About Fragrance Review Lab',
  'Learn who is behind Fragrance Review Lab, how we evaluate supplier claims, what a review covers and how to request a correction.',
);

export default function About() {
  const email = contact();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            '@context': 'https://schema.org',
            '@type': 'AboutPage',
            url: absolute('/about'),
            name: metadata.title,
            description: metadata.description,
            mainEntity: publisher,
          }),
        }}
      />
      <h1>About Fragrance Review Lab</h1>
      <p>
        Fragrance Review Lab is a research initiative in formation. We help
        buyers check what a fragrance supplier can show about a product, its
        origin and the batch they intend to buy.
      </p>
      <article>
        <h2>What can I check before ordering?</h2>
        <p>
          Start with the seller’s legal name and the exact product code on your
          quote. Ask which batch the sample came from and whether the same batch
          will be supplied. Compare the dates and identifiers on the documents
          with the sample label. Record any differences before placing an order.
        </p>
        <p>
          <Link href="/guides/verify-fragrance-supplier">
            Use the supplier checklist
          </Link>{' '}
          · <Link href="/sources">Find original sources</Link>
        </p>
        <h2>What does a review cover?</h2>
        <p>
          Our <Link href="/methodology">methodology</Link> separates seller
          claims, published evidence and customer experiences. A result for one
          sample applies to the batch and test conditions described. A missing
          profile or score tells you nothing about a seller’s quality.
        </p>
        <p>
          We cover fragrance oils, finished perfume, oud, raw materials,
          packaging and equipment. This site offers research and buyer
          education. It does not sell the products it examines.
        </p>
        <h2>Who is behind the project?</h2>
        <p>
          The founder has commercial interests in the fragrance industry.
          Independent oversight and the ownership and funding register are still
          pending. We make no claim to registered nonprofit status or laboratory
          accreditation. Read our{' '}
          <Link href="/governance">governance disclosures</Link> before relying
          on any finding.
        </p>
        <h2>Who makes the decisions?</h2>
        <p>
          Editors document the case. A separate reviewer must check the evidence
          and disclose any conflict. Affiliated businesses and competitors
          require independent decisions.
        </p>
        <p>
          <Link href="/services">Research services</Link> ·{' '}
          <Link href="/buyer-checklist">Build a buyer checklist</Link> ·{' '}
          <Link href="/contact">Contact and appeal options</Link>
        </p>
        <h2 id="contact">How can I flag an error?</h2>
        <p>
          Identify the page, quote the sentence in question and provide a public
          source that supports the change. Leave out personal details, receipts
          and private reports.
        </p>
        {email ? (
          <p>
            <a href={'mailto:' + email}>Contact the project team</a>
          </p>
        ) : (
          <p>
            A public email address is pending. Where submissions are open,
            signed-in readers can request a correction from the record page.
          </p>
        )}
        <p>
          <Link href="/corrections">
            Read published changes and withdrawals
          </Link>{' '}
          · <Link href="/privacy">Account privacy</Link>
        </p>
      </article>
    </>
  );
}
