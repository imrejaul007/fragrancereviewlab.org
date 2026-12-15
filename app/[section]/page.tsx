import Link from 'next/link';
import { notFound } from 'next/navigation';
import { section } from '../../lib/catalog';
import { search } from '../../lib/records';
import { positivePage } from '../../lib/terms.mjs';
import { cache } from 'react';
export const dynamic = 'force-dynamic';
type Props = {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
};
const get = cache(
  async (
    key: string,
    q: string,
    country: string,
    category: string,
    page: number,
  ) => {
    const s = section(key);
    if (!s) notFound();
    const result = await search({
      kind: s.kind,
      q,
      country,
      category,
      offset: (page - 1) * 50,
    });
    if (page > 1 && !result.records.length) notFound();
    return { s, ...result, key, q, country, category, page };
  },
);
async function load({ params, searchParams }: Props) {
  const p = await searchParams;
  const field = (s: unknown, n: number) =>
    typeof s === 'string' ? s.trim().slice(0, n) : '';
  return get(
    (await params).section,
    field(p.q, 100),
    field(p.country, 2).toUpperCase(),
    field(p.category, 100),
    positivePage(p.page),
  );
}
export async function generateMetadata(props: Props) {
  const { key, s, records, q, country, category, page } = await load(props);
  const filtered = !!(q || country || category);
  return {
    title: s.title + (page > 1 ? ' · Page ' + page : ''),
    description: s.description,
    alternates: {
      canonical: '/' + key + (!filtered && page > 1 ? '?page=' + page : ''),
    },
    robots: { index: !!records.length && !filtered, follow: true },
  };
}
export default async function Directory(props: Props) {
  const { key, s, records, q, country, category, page, nextOffset } =
    await load(props);
  const href = (n: number) => ({
    pathname: '/' + key,
    query: {
      ...(q && { q }),
      ...(country && { country }),
      ...(category && { category }),
      ...(n > 1 && { page: n }),
    },
  });
  return (
    <>
      <h1>{s.title}</h1>
      <p>{s.description}</p>
      <p>
        <Link href="/coverage">Browse geographic coverage</Link> ·{' '}
        <Link href="/reviewed-guides">Reviewed guides</Link>
      </p>
      {key === 'products' && (
        <p>
          <Link href="/product-research">Find product research methods</Link> ·{' '}
          <Link href="/product-types">Industry product types</Link>
        </p>
      )}
      <form className="inline">
        <input
          aria-label="Search"
          name="q"
          defaultValue={q}
          placeholder="Search research"
        />
        <input
          aria-label="Country ISO code"
          name="country"
          maxLength={2}
          defaultValue={country}
          placeholder="Country code"
        />
        {category && <input type="hidden" name="category" value={category} />}
        <button>Search</button>
        <Link href={'/' + key}>Reset</Link>
      </form>
      {records.length ? (
        <div className="grid">
          {records.map((r) => (
            <article key={r.slug}>
              <h2>
                <Link href={'/' + key + '/' + r.slug}>{r.title}</Link>
              </h2>
              <p>{r.summary}</p>
              <p className="muted">
                {r.country} {r.category}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <div data-empty="" className="notice">
          No published records match this search. Missing evidence does not
          imply a negative finding.{' '}
          <Link href="/methodology">Read our methodology</Link>
        </div>
      )}
      <nav aria-label="Directory pages">
        {page > 1 && (
          <Link rel="prev" href={href(page - 1)}>
            Previous
          </Link>
        )}
        {nextOffset !== null && (
          <Link rel="next" href={href(page + 1)}>
            Next
          </Link>
        )}
      </nav>
      <Link href="/compare">Compare published records</Link>
    </>
  );
}
