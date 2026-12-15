import { visible } from './site.mjs';
import { query } from './db';
import { guides } from './guides';
import { eligibleGuide, guideDigest } from './guide-policy.mjs';
export { guideDigest };
export async function approvedGuides() {
  if (!visible()) throw Error('Display paused');
  if (process.env.PUBLICATION_ENABLED !== 'true') return [];
  const rows = await query(
    "SELECT slug,digest,status,reviewed_at,reviewer_credit,editor_id,reviewer_id FROM guide_reviews WHERE status='approved'",
  );
  const map = new Map(rows.map((r) => [r.slug + ':' + r.digest, r]));
  return guides.flatMap((g) => {
    const r = map.get(g.slug + ':' + guideDigest(g));
    return eligibleGuide(g, r, true)
      ? [
          {
            ...g,
            status: 'approved educational guidance',
            reviewedAt: new Date(r.reviewed_at).toISOString(),
            reviewerCredit: String(r.reviewer_credit),
          },
        ]
      : [];
  });
}
export async function approvedGuide(slug: string) {
  return (await approvedGuides()).find((g) => g.slug === slug);
}
