import { query } from './db';
import { visible } from './site.mjs';
import { recordUrl } from './records';

export function validCursor(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[1-9]\d{0,18}$/.test(value) &&
    BigInt(value) <= 9223372036854775807n
  );
}

// Never select previous copy or staff identifiers. After withdrawal only
// the withdrawal notice remains public, even when paging through older events.
export async function changes(before?: string) {
  if (!visible()) throw Error('Display paused');
  const rows = await query(
    `SELECT c.id,c.record_id,c.operation,c.changed_at,c.public_note,
   CASE WHEN c.operation='correct' THEN r.title END AS title,
   CASE WHEN c.operation='correct' THEN r.slug END AS slug,r.kind
   FROM record_changes c JOIN records r ON r.id=c.record_id
   WHERE ($1::bigint IS NULL OR c.id<$1)
   AND ((r.status='published' AND c.operation='correct' AND EXISTS (SELECT 1 FROM visible_records v WHERE v.id=r.id)) OR (c.operation='withdraw' AND NOT EXISTS (SELECT 1 FROM visible_records v WHERE v.id=r.id)))
   ORDER BY c.id DESC LIMIT 26`,
    [before ?? null],
  );
  const items = rows
    .slice(0, 25)
    .map(({ slug, ...row }) => ({
      ...row,
      url: slug ? recordUrl(row.kind, slug) : null,
    }));
  return { items, nextBefore: rows.length > 25 ? items.at(-1)!.id : null };
}
