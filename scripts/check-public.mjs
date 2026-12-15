import { siteOrigin, absolute } from '../lib/site.mjs';
import assert from 'node:assert/strict';
import { lookup } from 'node:dns/promises';
const host = new URL(siteOrigin);
console.log(
  'Public checks',
  host.origin,
  await lookup(host.hostname, { all: true }),
);
async function get(path) {
  const r = await fetch(absolute(path), {
    redirect: 'manual',
    signal: AbortSignal.timeout(12000),
  });
  assert.equal(r.status, 200, path + ' returned ' + r.status);
  return await r.text();
}
const home = await get('/');
assert.match(home, /Fragrance Review Lab/);
assert.ok(home.includes('rel="canonical" href="' + siteOrigin + '/'));
const robots = await get('/robots.txt');
assert.ok(robots.includes(absolute('/sitemap.xml')));
assert.equal(JSON.parse(await get('/api/health')).status, 'ok');
const xml = await get('/sitemap.xml');
const locs = (x) => Array.from(x.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1]);
const pages = [];
if (xml.includes('<sitemapindex')) {
  for (const loc of locs(xml)) {
    assert.equal(new URL(loc).origin, siteOrigin);
    pages.push(...locs(await get(new URL(loc).pathname)));
  }
} else pages.push(...locs(xml));
assert.ok(pages.includes(absolute('/')));
assert.equal(new Set(pages).size, pages.length);
for (const url of pages) {
  assert.equal(new URL(url).origin, siteOrigin);
  assert.ok(!new URL(url).search);
}
for (const path of ['/about', '/methodology', '/governance', '/open-data']) {
  const url = absolute(path);
  assert.ok(pages.includes(url), path + ' missing from sitemap');
  const body = await get(path);
  assert.ok(
    body.includes('rel="canonical" href="' + url + '"'),
    path + ' canonical',
  );
  assert.doesNotMatch(body, /<meta [^>]*name="robots"[^>]*noindex/);
}
const recent = JSON.parse(await get('/api/v1/changes'));
assert.ok(Array.isArray(recent.items));
for (const item of recent.items) {
  assert.ok(
    !(
      'actor_id' in item ||
      'previous_body' in item ||
      'previous_title' in item ||
      'previous_summary' in item
    ),
  );
  if (item.operation === 'withdraw') assert.equal(item.url, null);
}
const records = JSON.parse(await get('/api/v1/records'));
assert.ok(Array.isArray(records.records));
assert.ok(records.records.every((record) => pages.includes(record.url)));
const approved = JSON.parse(await get('/api/v1/guides')).guides;
for (const g of approved) assert.ok(pages.includes(g.url));
assert.ok(pages.length >= Number(process.env.MIN_PUBLIC_URLS || 1));
assert.ok(approved.length >= Number(process.env.MIN_APPROVED_GUIDES || 0));
console.log({ urls: pages.length, approved: approved.length });
