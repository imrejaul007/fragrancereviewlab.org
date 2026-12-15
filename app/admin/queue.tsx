import Link from 'next/link';
import { query } from '../../lib/db';
import { positivePage } from '../../lib/terms.mjs';

export type Filters = Record<string, string | undefined>;

// Callers supply constant SQL with a deterministic order and bound data.
export async function queue(
  path: string,
  filters: Filters,
  key: string,
  label: string,
  sql: string,
  values: unknown[] = [],
) {
  const page = positivePage(filters[key]),
    size = 25;
  const rows = await query(sql + ' LIMIT 26 OFFSET $' + (values.length + 1), [
    ...values,
    (page - 1) * size,
  ]);
  const href = (n: number) => {
    const query = new URLSearchParams();
    for (const [name, value] of Object.entries(filters)) {
      if (typeof value === 'string' && !['message', 'done', key].includes(name))
        query.set(name, value);
    }
    if (n > 1) query.set(key, String(n));
    return path + (query.size ? '?' + query.toString() : '') + '#' + key;
  };
  const nav =
    page === 1 && rows.length <= size ? null : (
      <nav aria-label={label}>
        {page > 1 && <Link href={href(page - 1)}>Previous {label}</Link>}
        <span>Page {page}</span>
        {rows.length > size && <Link href={href(page + 1)}>Next {label}</Link>}
      </nav>
    );
  return { items: rows.slice(0, size), nav };
}
