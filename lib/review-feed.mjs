// Slugs identify public records. Never accept a merchant's rating, URL or HTML.
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const formats = { badge: 132, summary: 300, reviews: 480 };

export function parseFeed(params, widget = false) {
  const allowed = widget
    ? ['company', 'product', 'format', 'theme']
    : ['company', 'product', 'limit', 'before'];
  for (const key of params.keys()) {
    if (!allowed.includes(key) || params.getAll(key).length !== 1) return null;
  }
  const company = params.get('company'),
    product = params.get('product');
  const valid = (s) => s && s.length <= 100 && slugPattern.test(s);
  if (!valid(company) || (product !== null && !valid(product))) return null;
  const format = params.get('format') ?? 'summary',
    theme = params.get('theme') ?? 'light';
  if (!Object.hasOwn(formats, format) || !['light', 'dark'].includes(theme))
    return null;
  const limit = params.get('limit') ?? '5',
    before = params.get('before');
  if (!/^([1-9]|1[0-9]|20)$/.test(limit)) return null;
  if (
    before !== null &&
    (!/^[1-9][0-9]{0,18}$/.test(before) ||
      BigInt(before) > 9223372036854775807n)
  )
    return null;
  return {
    company,
    product,
    format,
    theme,
    limit: widget ? (format === 'reviews' ? 3 : 0) : Number(limit),
    before,
  };
}

// A single snapshot prevents a withdrawal between the scope check and the reads.
// Only the text list is paginated. A rating must never depend on the page size.
export const feedSQL = `
SELECT c.slug AS company_slug,c.title AS company_title,r.kind,r.slug,r.title,r.summary,
       r.affiliation,r.published_at,stats.*,quotes.items,
       CASE WHEN a.id IS NOT NULL THEN json_build_object(
         'status',a.result_status,'coverage',a.coverage,'publishedAt',a.published_at,
         'score',CASE WHEN a.result_status='rated' AND NOT a.conflicts AND NOT a.safety_concern
                       AND a.coverage>=80 THEN a.score END) END AS assessment
FROM visible_records c
JOIN visible_records r ON r.status='published' AND (
   ($2::text IS NULL AND r.id=c.id) OR
   (r.kind='product' AND r.parent_id=c.id AND r.slug=$2))
LEFT JOIN visible_assessments a ON r.kind='company' AND a.company_id=r.id AND a.status='published'
CROSS JOIN LATERAL (
  SELECT count(*)::int AS total,round(avg(rating),2)::float8 AS average,
         count(*) FILTER (WHERE purchase_status='verified')::int AS verified,
         count(*) FILTER (WHERE share_text)::int AS shared
  FROM submissions WHERE record_id=r.id AND kind='review' AND status='published'
) stats
CROSS JOIN LATERAL (
  SELECT coalesce(json_agg(page ORDER BY page.sort_id DESC),'[]'::json) AS items FROM (
    SELECT id AS sort_id,id::text AS cursor,rating,body,purchase_status,created_at
    FROM submissions WHERE record_id=r.id AND kind='review' AND status='published' AND share_text
      AND ($3::bigint IS NULL OR id<$3)
    ORDER BY id DESC LIMIT $4
  ) page
) quotes
WHERE c.kind='company' AND c.status='published' AND c.slug=$1`;

export async function readFeed(input, query, origin) {
  const { company, product, limit, before } = input;
  const [row] = await query(feedSQL, [
    company,
    product,
    before,
    limit ? limit + 1 : 0,
  ]);
  if (!row) return null;
  const path = row.kind === 'company' ? 'companies' : 'products';
  const page = row.items.slice(0, limit);
  return {
    version: 1,
    source: 'Fragrance Review Lab',
    company: { slug: row.company_slug, title: row.company_title },
    subject: {
      kind: row.kind,
      slug: row.slug,
      title: row.title,
      url: origin + '/' + path + '/' + row.slug,
      summary: row.summary,
      affiliation: row.affiliation,
      publishedAt: row.published_at,
    },
    community: {
      average: row.average,
      scale: 5,
      count: row.total,
      verifiedCount: row.verified,
      sharedTextCount: row.shared,
    },
    trustIndex: row.assessment,
    reviews: page.map((r) => ({
      rating: r.rating,
      text: r.body,
      purchaseStatus: r.purchase_status,
      submittedAt: r.created_at,
    })),
    nextBefore: row.items.length > limit ? page.at(-1).cursor : null,
  };
}
