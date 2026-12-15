import Link from 'next/link';
import Builder from './builder';
import { publicOrigin } from '../../lib/public-reviews';
import './business.css';

export const dynamic = 'force-dynamic';
export const metadata = {
  alternates: { canonical: '/business' },
  openGraph: {
    title: 'Fragrance review widgets and API',
    description:
      'Embed a research summary or approved reviews with sharing controls.',
    url: '/business',
  },
  title: 'Review widgets and API for businesses',
  description:
    'Add a company rating, product reviews or a research summary to your website with the Fragrance Review Lab widget builder and read-only API.',
};

export default async function Business({
  searchParams,
}: {
  searchParams: Promise<{ company?: string; product?: string }>;
}) {
  const initial = await searchParams;
  const value = (s: unknown) =>
    typeof s === 'string' &&
    s.length <= 100 &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)
      ? s
      : '';
  return (
    <div className="business">
      <div className="eyebrow">For businesses</div>
      <h1>Show reviews on your website</h1>
      <p>
        Use a company profile on your homepage or connect a product to its own
        reviews. Every widget links back to the research behind it.
      </p>
      <Builder
        origin={publicOrigin()}
        initialCompany={value(initial.company)}
        initialProduct={value(initial.product)}
      />
      <section>
        <h2>Where to place the widget</h2>
        <div className="grid">
          <article>
            <b>Homepage &amp; footer</b>
            <p>
              Choose Company and use the badge for a compact rating or the
              summary for research findings and the FRL Trust Index.
            </p>
          </article>
          <article>
            <b>Product pages</b>
            <p>
              Choose Product and match the company and product slugs. Store the
              product slug in a product metafield or CMS field so each page uses
              its own reviews.
            </p>
          </article>
          <article>
            <b>Shopify &amp; WordPress</b>
            <p>
              Paste the iframe into a Custom Liquid section or a Custom HTML
              block that permits iframes. For emails, use the profile link
              instead.
            </p>
          </article>
        </div>
      </section>
      <section id="api">
        <div className="eyebrow">Developer reference · v1</div>
        <h2>Read public reviews with JSON</h2>
        <p>
          Use a GET request without credentials. Find the final part of each
          profile URL in the <Link href="/companies">company</Link> and{' '}
          <Link href="/products">product</Link> directories. The names below are
          placeholders.
        </p>
        <pre>{`GET /api/v1/reviews?company=company-slug
GET /api/v1/reviews?company=company-slug&product=product-slug&limit=5`}</pre>
        <p>
          Only published profiles appear. Product requests must match the
          published parent company. Company ratings cover direct company
          reviews. They exclude product ratings.
        </p>
        <dl>
          <dt>community</dt>
          <dd>
            Average out of five across all published reviews, total count,
            verified purchase count and shared text count. A null average means
            there are no ratings.
          </dd>
          <dt>trustIndex</dt>
          <dd>
            Separate FRL assessment out of 100 with status and evidence
            coverage. Only available for companies. Never present a missing
            score as zero.
          </dd>
          <dt>reviews</dt>
          <dd>
            Most recently submitted public reviews shared with permission.
            Request 1–20 per page, default 5. For the next page pass{' '}
            <code>nextBefore</code> as <code>before</code> until it is null.
          </dd>
          <dt>Errors</dt>
          <dd>
            400 invalid query · 404 no matching published profile · 429 slow
            down · 503 service unavailable. Follow Retry-After and hide stale
            results on errors.
          </dd>
        </dl>
        <p>
          Render text as plain text. Display the exact subject, rating scale,
          count, purchase status and source link. Include all feedback fairly.
          Refresh on each view and remove withdrawn content. A review does not
          imply certification or endorsement.
        </p>
        <Link href="/api/v1/reviews/openapi.json">OpenAPI specification</Link> ·{' '}
        <Link href="/review-policy">Review policy</Link> ·{' '}
        <Link href="/methodology">Scoring method</Link>
      </section>
    </div>
  );
}
