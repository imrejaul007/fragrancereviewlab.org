import locales from '../content/locales.json';
import checklists from '../content/localized-buyer-checklists.json';
import { findGuide } from './guides';
import { guideDigest, eligibleGuide } from './guide-policy.mjs';
import { query } from './db';
import { visible } from './site.mjs';
export const translations = locales.map((locale) => {
  const checklist = checklists.find((x) => x.locale === locale.locale)!;
  const source = findGuide(checklist.sourceGuide)!;
  return {
    ...locale,
    slug: 'translation-' + locale.locale,
    checklist,
    sourceDigest: guideDigest(source),
  };
});
export const reviewItem = (slug: string) =>
  findGuide(slug) ?? translations.find((t) => t.slug === slug);
export async function approvedTranslations() {
  if (!visible()) throw Error('Display paused');
  if (process.env.PUBLICATION_ENABLED !== 'true') return [];
  const rows = await query(
    "SELECT slug,digest,status,reviewed_at,reviewer_credit,editor_id,reviewer_id FROM guide_reviews WHERE status='approved'",
  );
  const valid = (g: any) => rows.find((r) => eligibleGuide(g, r, true));
  return translations.flatMap((t) => {
    const row = valid(t),
      source = findGuide(t.checklist.sourceGuide);
    return row && source && valid(source)
      ? [
          {
            ...t,
            credit: row.reviewer_credit,
            date: new Date(row.reviewed_at).toISOString(),
          },
        ]
      : [];
  });
}
