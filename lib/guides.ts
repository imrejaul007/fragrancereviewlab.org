import { normalize } from './terms.mjs';
import foundation from '../content/guides-foundation.json';
import buyers from '../content/guides-buyers.json';
import specialist from '../content/guides-specialist.json';
import countryMap from '../content/country-guide-map.json';
export const countryGuides: Record<string, string> = countryMap;
export const guideCountryNames = new Intl.DisplayNames(['en'], {
  type: 'region',
});
export const countryForGuide = (slug: string) =>
  Object.keys(countryGuides).find((code) => countryGuides[code] === slug);
export const guides = [...foundation, ...buyers, ...specialist];
export const guideCategories = [...new Set(guides.map((g) => g.category))];
export function findGuide(slug: string) {
  return guides.find((g) => g.slug === slug);
}
export function searchGuides(q: string, category = '', country = '') {
  const terms = normalize(q).split(/\s+/).filter(Boolean);
  return guides.filter((g) => {
    const code = countryForGuide(g.slug);
    const haystack = normalize(
      [
        g.title,
        g.summary,
        g.method,
        g.limits,
        g.category,
        g.question,
        g.answer,
        g.slug,
        code ?? '',
        code ? (guideCountryNames.of(code) ?? '') : '',
        ...g.sources.map((s) => s.title),
      ].join(' '),
    );
    return (
      (!category || g.category === category) &&
      (!country || code === country) &&
      terms.every((t) => haystack.includes(t))
    );
  });
}
