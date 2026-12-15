import Link from 'next/link';
import { sections } from '../../lib/catalog';
import { pageMeta } from '../../lib/metadata';
import { communityOpen } from '../../lib/accounts';
export const dynamic = 'force-dynamic';
export const metadata = pageMeta(
  '/services',
  'Research services and tools',
  'Explore buyer checklists, company and product research, reviews, case reporting and developer resources.',
);
export default function Services() {
  return (
    <>
      <h1>Research services and tools</h1>
      <p>
        Choose a task. FRL provides research tools and educational material. We
        do not sell fragrances, issue certificates or take orders for laboratory
        testing.
      </p>
      <div className="grid">
        {[
          [
            '/buyer-checklist',
            'Plan a purchase',
            'Prepare a printable list of questions by market and product.',
          ],
          [
            '/product-research',
            'Choose an evaluation method',
            'Find an approach for a particular material, application or service.',
          ],
          [
            '/compare',
            'Compare published evidence',
            'Select up to four records to review their scope and sources.',
          ],
          [
            '/reviewed-guides',
            'Find reviewed guidance',
            'Only independently approved current revisions appear here.',
          ],
          [
            '/research-protocols',
            'Plan an investigation',
            'See the fields researchers use to document a case.',
          ],
          [
            '/coverage',
            'Explore a market',
            'Check for a dedicated country guide or use the general questions.',
          ],
          [
            '/contact',
            'Send feedback',
            communityOpen()
              ? 'Open a published record to submit a review, complaint or reply.'
              : 'Find correction instructions. Public review submissions are closed.',
          ],
          [
            '/business',
            'Display reviews',
            'Create a company or product widget for an eligible published profile.',
          ],
          [
            '/open-data',
            'Use public data',
            'Find the read-only feeds, source registry and experimental AI interface.',
          ],
        ].map(([url, title, description]) => (
          <Link key={url} className="panel" href={url}>
            <h2>{title}</h2>
            <p>{description}</p>
          </Link>
        ))}
      </div>
      <h2>Research directories</h2>
      <p>
        These are the areas we cover. A directory can be empty while the
        corresponding evidence is being collected.
      </p>
      <dl>
        {Object.entries(sections).map(([path, s]) => (
          <div key={path}>
            <dt>
              <Link href={'/' + path}>{s.title}</Link>
            </dt>
            <dd>{s.description}</dd>
          </div>
        ))}
      </dl>
      <h2>External reputation research</h2>
      <p>
        Research into external review platforms and social media is planned. Any
        future analysis should identify the source, date, permission to reuse
        the information and limitations of the sample. External ratings are
        separate from FRL community reviews.
      </p>
    </>
  );
}
