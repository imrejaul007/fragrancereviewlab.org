import { approvedGuides } from './guide-publication';
import { approvedTranslations } from './languages';
import { countryForGuide, searchGuides } from './guides';
import { absolute } from './site.mjs';
import { matches } from './terms.mjs';

export async function publishedGuidance(
  q = '', category = '', country = '', slug = '',
) {
  const approved = await approvedGuides();
  if (!approved.length) return [];
  const hits = new Set(searchGuides(q, category, country.toUpperCase()).map(g => g.slug));
  return approved
    .filter(g => (!slug || g.slug === slug) && hits.has(g.slug))
    .map(g => ({
      ...g,
      country: countryForGuide(g.slug) ?? null,
      url: absolute('/guides/' + g.slug),
    }));
}

// These short checklists have a separate scope and approval from full articles.
export async function publishedChecklists(locale = '', q = '') {
  const live = await approvedTranslations();
  return live.filter(t =>
    (!locale || t.locale.toLowerCase() === locale.toLowerCase()) &&
    matches([t.title,t.intro,t.checklist.title,...t.checklist.checks].join(' '), q),
  ).map(t => ({
    locale: t.locale,
    title: t.checklist.title,
    checks: t.checklist.checks,
    notice: t.notice,
    url: absolute('/languages/' + t.locale),
    source: absolute('/guides/' + t.checklist.sourceGuide),
    reviewedAt: t.date,
    reviewerCredit: String(t.credit),
  }));
}

export function validFilters(params: URLSearchParams, allowed: string[]) {
  return [...params].every(([key, value]) =>
    allowed.includes(key) && params.getAll(key).length === 1 && value.length <= 100,
  );
}
