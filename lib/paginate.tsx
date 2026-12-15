import Link from 'next/link';
import { notFound } from 'next/navigation';
import { positivePage } from './terms.mjs';
export function paginate<T>(
  rows: T[],
  raw: string | undefined,
  path: string,
  params: Record<string, string>,
) {
  const page = positivePage(raw),
    size = 25;
  const pages = Math.max(1, Math.ceil(rows.length / size));
  if (page > pages) notFound();
  const filters = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v),
  );
  const url = (n: number) => ({
    pathname: path,
    query: { ...filters, ...(n > 1 ? { page: n } : {}) },
  });
  const nav =
    pages > 1 ? (
      <nav aria-label="Search results">
        {page > 1 && <Link href={url(page - 1)}>Previous</Link>}
        <span>
          Page {page} of {pages}
        </span>
        {page < pages && <Link href={url(page + 1)}>Next</Link>}
      </nav>
    ) : null;
  return { items: rows.slice((page - 1) * size, page * size), nav };
}
