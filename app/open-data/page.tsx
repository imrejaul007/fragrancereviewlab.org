import { pageMeta } from '../../lib/metadata';
import Link from 'next/link';
export const metadata = pageMeta(
  '/open-data',
  'Open research data',
  'Explore public fragrance research APIs, source references, education feeds and read-only tools for AI assistants.',
);
export default function Page() {
  return (
    <>
      <h1>Open research data</h1>
      <p>
        The research feed lists published records. The{' '}
        <Link href="/business">business API and widgets</Link> provide public
        ratings and review text shared with permission. Absence of a record is
        not a negative finding.
      </p>
      <p>
        <Link href="/api/v1/records">Research records JSON</Link> ·{' '}
        <Link href="/api/health">Service health</Link> ·{' '}
        <Link href="/api/v1/sources">Official source registry JSON</Link> ·{' '}
        <Link href="/api/v1/guides">Approved educational guides JSON</Link> ·{' '}
        <a href="/api/v1/checklists">Reviewed translations JSON</a>
      </p>
      <p>
        Use the read-only MCP endpoint <code>/api/mcp</code> with POST and
        JSON-RPC. Client interoperability testing is ongoing.
      </p>
      <h2>Search reviewed education</h2>
      <p><Link href="/reviewed-guides">Browse and filter reviewed guides</Link> by keyword, topic and destination.</p>
      <p>Use <code>/api/v1/guides</code> or <code>search_approved_guides</code> with a query, slug, category or two-letter country code. A country filter returns dedicated guides only. Search methods, questions, answers and source titles using <code>q</code>.</p>
      <p>Use <code>/api/v1/checklists?locale=fr</code> or <code>search_approved_checklists</code> for short translated checklists. Each entry links to the English source and its translated checklist. Both revisions require approval.</p>
      <h2>Find and cite a record</h2>
      <p>
        Search <code>/api/v1/records?q=oud&amp;country=IN</code>. Filter by kind
        or category. For each following page send <code>after</code> with the
        previous nextAfter value. Stop at null. Cite the returned URL and date.
        Request a company assessment through{' '}
        <code>/api/v1/assessments?slug=company-slug</code>.
      </p>
      <p>
        Call initialize and tools/list, then search_records, get_record,
        get_company_credibility, get_changes, search_approved_checklists or search_approved_guides. Read
        structuredContent.data and nextAfter. A missing company, an unrated
        company and a service error have different meanings. Never infer a
        negative rating from missing data.
      </p>
      <h2>Read the evidence behind a finding</h2>
      <p>Follow <code>dataUrl</code> in a search result to read the public corrections and, where available, the sample, method, observations, limitations and funding. Cite the human-readable URL and update date. Remove a cached finding when its detail endpoint returns 404. Retry a temporary 503 response.</p>
      <h2>Track corrections and withdrawals</h2>
      <p>
        <a href="/api/v1/changes">Recent changes JSON</a> returns the latest 25
        public notices. The MCP tool <code>get_changes</code> returns the same page in <code>structuredContent.data</code>. For older entries pass <code>before</code> with the
        returned <code>nextBefore</code> until it is null. Match{' '}
        <code>record_id</code> to the research feed. Refresh corrected entries
        and remove withdrawn ones. Withdrawal notices omit the original title
        and URL.
      </p>
      <p> External reputation integrations and bulk datasets remain pending.</p>
    </>
  );
}
