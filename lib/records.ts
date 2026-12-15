import { ratingsReady } from './editorial';
import { sections } from './catalog';
import { query } from './db';
import { absolute, visible } from './site.mjs';
import { searchPattern } from './terms.mjs';
export function recordUrl(kind: string, slug: string) {
  const key = Object.keys(sections).find(
    (k) => sections[k as keyof typeof sections].kind === kind,
  );
  if (!key) throw Error('Unknown record kind');
  return absolute('/' + key + '/' + slug);
}
export const recordFields =
  'id,kind,slug,title,summary,country,category,affiliation,evidence,published_at,updated_at,author_credit,reviewer_credit';
export function cite(r: any) {
  return { ...r, url: recordUrl(r.kind, r.slug) };
}
type Search = {
  kind?: string;
  q?: string;
  country?: string;
  category?: string;
  offset?: number;
  limit?: number;
  after?: string;
};
export async function search({
  kind = '',
  q = '',
  country = '',
  category = '',
  offset = 0,
  limit = 50,
  after = '0',
}: Search) {
  if (!visible()) throw Error('Display paused');
  const rows = await query(
    `SELECT ${recordFields} FROM records
 WHERE status='published' AND ($1='' OR kind=$1) AND ($2='' OR country=$2)
 AND ($3='' OR category=$3) AND normalize(regexp_replace(normalize(title || ' ' || summary, NFKD), U&'[\\0300-\\036f]', '', 'g'), NFC) ~* ALL($4::text[])
 AND id > $5::bigint ORDER BY id LIMIT $6 OFFSET $7`,
    [
      kind,
      country.toUpperCase(),
      category,
      searchPattern(q),
      after,
      limit + 1,
      offset,
    ],
  );
  const records = rows.slice(0, limit).map(cite);
  return {
    records,
    nextOffset: rows.length > limit ? offset + limit : null,
    nextAfter: rows.length > limit ? String(records.at(-1).id) : null,
  };
}
export async function credibility(slug: string) {
  if (!visible()) throw Error('Display paused');
  const [r] = await query(
    `SELECT r.slug,r.title,a.score,a.coverage,a.result_status,a.criteria,a.published_at FROM records r
 LEFT JOIN assessments a ON a.company_id=r.id AND a.status='published' AND $2::boolean AND a.result_status='rated' AND a.coverage>=80 AND NOT a.conflicts AND NOT a.safety_concern
 WHERE r.kind='company' AND r.status='published' AND r.slug=$1`,
    [slug, ratingsReady()],
  );
  if (!r) return null;
  const ids = Object.values(r.criteria ?? {}).map((c: any) => c.evidenceId);
  const sources = ids.length
    ? await query(
        "SELECT id,kind,slug,title FROM records WHERE status='published' AND id=ANY($1::bigint[])",
        [ids],
      )
    : [];
  return {
    ...r,
    url: recordUrl('company', r.slug),
    sources: sources.map(cite),
    result_status: r.result_status ?? 'not_rated',
  };
}
