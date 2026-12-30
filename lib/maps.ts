import {baseOffset,baseShardNames,capacity} from './sitemap-policy.mjs';
import { approvedTranslations } from './languages';
import { sections } from './catalog';
import { query } from './db';
import { approvedGuides } from './guide-publication';
import { absolute, visible } from './site.mjs';
import { recordUrl } from './records';
import { marketIndexPaths } from './markets';
const batch = 10000;
const xml = (text: string) =>
  new Response('<?xml version="1.0" encoding="UTF-8"?>\n' + text, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
function entry(url: string, date?: Date) {
  const loc = url
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  return (
    '<url><loc>' +
    loc +
    '</loc>' +
    (date ? '<lastmod>' + date.toISOString() + '</lastmod>' : '') +
    '</url>'
  );
}
export async function sitemap(file?: string) {
  if (!visible()) throw Error('Paused');
  const offset = file ? baseOffset(file) : null;
  if (file && offset === null && !/^(0|[1-9][0-9]{0,14})\.xml$/.test(file))
    return new Response(null, { status: 404 });
  const urls: string[] = [];
  if (!file || offset !== null) {
    const kinds = await query(
      "SELECT DISTINCT kind FROM visible_records WHERE status='published'",
    );
    const paths = [
      '/',
      '/about',
      '/contact',
      '/terms',
      '/services',
      '/buyer-checklist',
      '/accessibility',
      '/methodology',
      '/governance',
      '/review-policy',
      '/open-data',
      '/business',
      '/coverage',
      '/sources',
      '/product-types',
    ];
    for (const [key, s] of Object.entries(sections))
      if (kinds.some((k) => k.kind === s.kind)) paths.push('/' + key);
    if (
      !paths.includes('/corrections') &&
      (
        await query(
          "SELECT 1 FROM record_changes c JOIN records r ON r.id=c.record_id WHERE (r.status='published' AND c.operation='correct' AND EXISTS (SELECT 1 FROM visible_records v WHERE v.id=r.id)) OR (r.status='withdrawn' AND c.operation='withdraw') LIMIT 1",
        )
      ).length
    )
      paths.push('/corrections');
    const approved = await approvedGuides();
    const translations = await approvedTranslations();
    paths.push(...await marketIndexPaths(approved));
    urls.push(
      ...translations.map((t) =>
        entry(absolute('/languages/' + t.locale), new Date(t.date)),
      ),
    );
    if (approved.length) paths.push('/reviewed-guides', '/faq');
    urls.push(
      ...Array.from(new Set(paths)).map((p) => entry(absolute(p))),
      ...approved.map((g) =>
        entry(absolute('/guides/' + g.slug), new Date(g.reviewedAt)),
      ),
    );
  }
  if (offset !== null) {
    if (offset >= urls.length) return new Response(null, {status:404});
    urls.splice(offset + capacity);
    urls.splice(0, offset);
  }
  if (!file) {
    const buckets = await query(
      "SELECT DISTINCT ((id-1)/10000) AS n FROM visible_records WHERE status='published' ORDER BY n",
    );
    if (urls.length + batch > capacity || buckets.length > 1 || buckets[0]?.n > '0') {
      const names = [...baseShardNames(urls.length), ...buckets.map((b) => b.n)];
      if (names.length > capacity)
        throw Error('Sitemap partition capacity exceeded');
      return xml(
        '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          names
            .map(
              (n) =>
                '<sitemap><loc>' +
                absolute('/sitemaps/' + n + '.xml') +
                '</loc></sitemap>',
            )
            .join('') +
          '</sitemapindex>',
      );
    }
  }
  if (offset === null) {
    const start = BigInt(file?.split('.')[0] ?? '0') * BigInt(batch);
    if (start >= 9223372036854775807n)
      return new Response(null, { status: 404 });
    const end = start + BigInt(batch);
    const rows = await query(
      "SELECT kind,slug,updated_at FROM visible_records WHERE status='published' AND id>$1 AND id<=$2 ORDER BY id",
      [
        String(start),
        String(end > 9223372036854775807n ? 9223372036854775807n : end),
      ],
    );
    if (file && !rows.length) return new Response(null, { status: 404 });
    urls.push(
      ...rows.map((r) =>
        entry(recordUrl(r.kind, r.slug), new Date(r.updated_at)),
      ),
    );
  }
  if (urls.length > capacity) throw Error('Sitemap URL capacity exceeded');
  return xml(
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls.join('') +
      '</urlset>',
  );
}
