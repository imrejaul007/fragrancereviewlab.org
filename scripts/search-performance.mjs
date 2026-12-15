// Read-only Search Console export. Output is private; never commit it.
import { siteOrigin } from '../lib/site.mjs';
const domain = 'sc-domain:' + new URL(siteOrigin).hostname;
const [startDate, endDate] = process.argv.slice(2);
const valid = (d) =>
  typeof d === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(d) &&
  !Number.isNaN(Date.parse(d)) &&
  new Date(d).toISOString().slice(0, 10) === d;
if (!valid(startDate) || !valid(endDate) || startDate > endDate)
  throw Error(
    'Usage: node scripts/search-performance.mjs YYYY-MM-DD YYYY-MM-DD',
  );
const token = process.env.GSC_ACCESS_TOKEN;
if (!token)
  throw Error(
    'Set GSC_ACCESS_TOKEN to a short-lived OAuth token with webmaster.readonly scope.',
  );
const property = process.env.GSC_PROPERTY || domain;
if (![domain, siteOrigin + '/'].includes(property))
  throw Error(
    'Unexpected property; use a verified Fragrance Review Lab property.',
  );
const endpoint =
  'https://www.googleapis.com/webmasters/v3/sites/' +
  encodeURIComponent(property) +
  '/searchAnalytics/query';
const limit = 25000;
async function collect(date, dimensions, scope) {
  const rows = [];
  for (let startRow = 0; ; startRow += limit) {
    const request = {
      startDate: date,
      endDate: date,
      type: 'web',
      dataState: 'final',
      dimensions,
      rowLimit: limit,
      startRow,
      ...(scope ? { scope } : {}),
    };
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(60000),
    });
    if (!response.ok)
      throw Error(
        'Search Console returned HTTP ' + response.status + ' for ' + date,
      );
    const data = await response.json();
    const batch = data.rows ?? [];
    if (!Array.isArray(batch)) throw Error('Unexpected rows');
    rows.push(...batch);
    if (batch.length < limit) break;
  }
  return rows.map((r) => ({
    ...Object.fromEntries(dimensions.map((d, i) => [d, r.keys[i]])),
    date,
    clicks: r.clicks,
    impressions: r.impressions,
    ctr: r.ctr,
    position: r.position ?? null,
  }));
}
const day = 86400000,
  first = Date.parse(startDate),
  last = Date.parse(endDate);
if ((last - first) / day > 30) throw Error('Maximum 31 days per export');
const result = {
  property,
  startDate,
  endDate,
  generatedAt: new Date().toISOString(),
  source: 'Google Search Console Search Analytics API',
  limitations:
    'Finalized data only; anonymized and low-volume queries may be omitted, API row limits apply. AI reporting is Google-specific and not ChatGPT visibility. Empty results do not establish zero demand.',
  countryPage: [],
  countryQueryPage: [],
  generativeAiCountryPage: process.env.GSC_INCLUDE_AI === 'true' ? [] : null,
};
for (let t = first; t <= last; t += day) {
  const date = new Date(t).toISOString().slice(0, 10);
  result.countryPage.push(...(await collect(date, ['country', 'page'])));
  result.countryQueryPage.push(
    ...(await collect(date, ['country', 'query', 'page'])),
  );
  if (result.generativeAiCountryPage)
    result.generativeAiCountryPage.push(
      ...(await collect(date, ['country', 'page'], 'generativeAi')),
    );
}
process.stdout.write(JSON.stringify(result, null, 2) + '\n');
