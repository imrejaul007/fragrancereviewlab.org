import Link from 'next/link';
import { notFound } from 'next/navigation';
import { query } from '../../lib/db';
import { positivePage, searchPattern } from '../../lib/terms.mjs';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Compare research records',
  robots: { index: false, follow: true },
  alternates: { canonical: '/compare' },
};
export default async function Compare({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string; q?: string; page?: string }>;
}) {
  const p = await searchParams;
  const ids = Array.from(
    new Set(
      String(p.ids ?? '')
        .split(',')
        .filter(
          (v) => /^[1-9]\d{0,18}$/.test(v) && BigInt(v) <= 9223372036854775807n,
        ),
    ),
  ).slice(0, 4);
  const q = String(p.q ?? '').slice(0, 100),
    page = positivePage(p.page);
  const base =
    "FROM visible_records WHERE status='published' AND kind IN ('company','product') ";
  const list = await query(
    'SELECT id,title,kind ' +
      base +
      `AND normalize(regexp_replace(normalize(title || ' ' || summary, NFKD),
       U&'[\\0300-\\036f]', '', 'g'), NFC) ~* ALL($1::text[])
       ORDER BY title,id LIMIT 21 OFFSET $2`,
    [searchPattern(q), (page - 1) * 20],
  );
  if (page > 1 && !list.length) notFound();
  const selected = ids.length
    ? await query(
        'SELECT id,title,kind,summary,country,category,affiliation,evidence ' +
          base +
          'AND id=ANY($1::bigint[]) ORDER BY array_position($1::bigint[],id)',
        [ids],
      )
    : [];
  const url = (values: string[], n = page) => ({
    pathname: '/compare',
    query: { ids: values.join(','), q, page: n },
  });
  return (
    <>
      <h1>Compare published research</h1>
      <p>Choose up to four companies or products.</p>
      <div className="grid">
        {selected.map((r) => (
          <article key={r.id}>
            <h2>{r.title}</h2>
            <p>{r.summary}</p>
            <p>
              {r.country} · {r.category}
            </p>
            <p>Affiliation: {r.affiliation}</p>
            <p>{r.evidence.length} evidence references</p>
            <Link href={url(ids.filter((v) => v !== r.id))}>
              Remove {r.title}
            </Link>
          </article>
        ))}
      </div>
      <form className="inline">
        <input type="hidden" name="ids" value={ids.join(',')} />
        <input
          name="q"
          aria-label="Find a company or product"
          defaultValue={q}
        />
        <button>Find records</button>
        <Link href="/compare">Reset</Link>
      </form>
      {list.slice(0, 20).map((r) => (
        <p key={r.id}>
          {r.title} · {r.kind}{' '}
          {ids.includes(r.id)
            ? 'Selected'
            : ids.length < 4 && (
                <Link href={url([...ids, r.id])}>Add {r.title}</Link>
              )}
        </p>
      ))}
      {!list.length && <p>No eligible records found.</p>}
      <nav aria-label="Search pages">
        {page > 1 && <Link href={url(ids, page - 1)}>Previous</Link>}
        {list.length > 20 && <Link href={url(ids, page + 1)}>Next</Link>}
      </nav>
    </>
  );
}
