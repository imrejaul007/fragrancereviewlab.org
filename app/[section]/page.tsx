import { changes, validCursor } from '../../lib/changes';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { categories, section } from '../../lib/catalog';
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
    before?: string,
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
    const register =
      key === 'corrections' && !q && !country && !category && page === 1
        ? await changes(before)
        : null;
    if (before && !register?.items.length) notFound();
    return { register, before, s, ...result, key, q, country, category, page };
  },
);
async function load({ params, searchParams }: Props) {
  const p = await searchParams;
  const field = (s: unknown, n: number) =>
    typeof s === 'string' ? s.trim().slice(0, n) : '';
  if (p.before !== undefined && !validCursor(p.before)) notFound();
  return get(
    (await params).section,
    field(p.q, 100),
    field(p.country, 2).toUpperCase(),
    field(p.category, 100),
    positivePage(p.page),
    p.before,
  );
}
export async function generateMetadata(props: Props) {
  const { register, before, key, s, records, q, country, category, page } =
    await load(props);
  const filtered = !!(q || country || category);
  return {
    title: s.title + (page > 1 ? ' · Page ' + page : ''),
    description: s.description,
    alternates: {
      canonical: '/' + key + (!filtered && page > 1 ? '?page=' + page : ''),
    },
    robots: {
      index:
        !!(records.length || register?.items.length) && !filtered && !before,
      follow: true,
    },
  };
}
export default async function Directory(props: Props) {
  const {
    register,
    before,
    key,
    s,
    records,
    q,
    country,
    category,
    page,
    nextOffset,
  } = await load(props);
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
      <div className="eyebrow">Research directory</div><h1>{s.title}</h1>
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
      {key === 'corrections' && (
        <>
          <p>
            <Link href="/about#contact">Request a correction</Link> ·{' '}
            <a href="/api/v1/changes">Download recent changes as JSON</a>
          </p>
          {register && (
            <>
              <h2>Changes to published records</h2>
              {!register.items.length && <p>No changes have been published.</p>}
              {register.items.map((item) => (
                <article key={item.id}>
                  <h3>
                    {item.operation === 'withdraw'
                      ? 'Withdrawal'
                      : 'Correction'}{' '}
                    · {item.kind} #{item.record_id}
                  </h3>
                  <time dateTime={item.changed_at.toISOString()}>
                    {item.changed_at.toISOString().slice(0, 10)}
                  </time>
                  {item.url && (
                    <p>
                      <a href={item.url}>{item.title}</a>
                    </p>
                  )}
                  <p>{item.public_note}</p>
                </article>
              ))}
              <nav aria-label="Change history">
                {before && <Link href="/corrections">Latest changes</Link>}
                {register.nextBefore && (
                  <Link href={'/corrections?before=' + register.nextBefore}>
                    Older changes
                  </Link>
                )}
              </nav>
            </>
          )}
          <h2>Separate editorial notices</h2>
        </>
      )}
      <form className="inline filters" role="search">
        <input
          aria-label="Search"
          name="q"
          defaultValue={q}
          placeholder={"Search " + s.title.toLowerCase()}
        />
        <input
          aria-label="Country ISO code"
          name="country"
          maxLength={2}
          defaultValue={country}
          placeholder="Country (e.g. AE)"
        />
        <select name="category" aria-label="Category" defaultValue={category}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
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
      ) : register?.items.length ? (
        <p>No separate notices.</p>
      ) : (
        <div data-empty="" className="notice">
          No published records match this search. Missing evidence does not
          imply a negative finding.{' '}
          <Link href="/methodology">Read our methodology</Link> · <Link href="/guides">Browse buyer guides</Link>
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

