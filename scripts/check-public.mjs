import { siteOrigin, absolute } from '../lib/site.mjs';
import assert from 'node:assert/strict';
import { connect } from 'node:tls';
import { lookup } from 'node:dns/promises';
const host = new URL(siteOrigin);
console.log(
  'Public checks',
  host.origin,
  await lookup(host.hostname, { all: true }),
);
function floor(key, fallback) {
  const v = process.env[key] || String(fallback);
  assert.match(v,/^\d{1,8}$/,key+' must be a nonnegative integer');
  return Number(v);
}
if (host.protocol === 'https:') {
  const expiry = await new Promise((resolve, reject) => {
    const socket = connect({
      host: host.hostname,
      port: Number(host.port || 443),
      servername: host.hostname,
      rejectUnauthorized: true,
    }, () => {
      resolve(Date.parse(socket.getPeerCertificate().valid_to));
      socket.end();
    });
    socket.once('error', reject);
    socket.setTimeout(12000, () => socket.destroy(Error('TLS timeout')));
  });
  const days = Math.floor((expiry-Date.now())/86400000);
  assert.ok(days >= floor('MIN_TLS_DAYS', 14), 'TLS certificate expires in '+days+' days');
  console.log('TLS certificate days remaining', days);
}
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
function checkCanonical(body, expected) {
  const links = [...body.matchAll(/<link\b[^>]*>/gi)]
    .map(([tag]) => tag)
    .filter((tag) => /\brel="canonical"/i.test(tag));
  assert.equal(links.length, 1, expected + ' requires one canonical');
  const href = links[0].match(/\bhref="([^"]+)"/i)?.[1];
  assert.ok(href, 'Missing href on ' + expected);
  // URL serialization treats the bare origin and its root slash identically.
  assert.equal(new URL(href).href, new URL(expected).href, expected);
}
checkCanonical(home, absolute('/'));
const robots = await get('/robots.txt');
assert.ok(robots.includes(absolute('/sitemap.xml')));
const health = JSON.parse(await get('/api/health'));
assert.equal(health.status, 'ok');
if (process.env.FRL_EXPECTED_SHA) {
  assert.match(process.env.FRL_EXPECTED_SHA, /^[a-f0-9]{40}$/);
  assert.equal(health.revision, process.env.FRL_EXPECTED_SHA, 'Unexpected deployed revision');
}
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
for (const path of ['/about','/contact','/terms','/services','/buyer-checklist','/accessibility',
  '/methodology','/governance','/review-policy','/open-data','/business','/coverage','/sources','/product-types']) {
  const url = absolute(path);
  assert.ok(pages.includes(url), path + ' missing from sitemap');
  const body = await get(path);
  checkCanonical(body, url);
  assert.equal((body.match(/<h1[ >]/g) ?? []).length, 1, path);
  if (path === '/contact' && process.env.REQUIRE_PUBLIC_CONTACT === 'true')
    assert.match(body,/href="mailto:/, 'Missing public contact');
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
const localized = JSON.parse(await get('/api/v1/checklists')).checklists;
for (const c of localized) {
  assert.ok(pages.includes(c.url) && pages.includes(c.source), 'Missing checklist or source');
}
const visibleRecords = pages.filter(url =>
  /^\/(companies|products|lab-reports|documents|research|alerts|verification|countries|corrections)\/[^/]+$/.test(new URL(url).pathname));
assert.ok(visibleRecords.length >= floor('MIN_PUBLIC_RECORDS',0), 'Published record inventory is below its threshold');
assert.ok(localized.length >= floor('MIN_PUBLIC_CHECKLISTS',0), 'Approved translation inventory is below its threshold');
assert.ok(pages.length >= floor('MIN_PUBLIC_URLS',15));
assert.ok(approved.length >= floor('MIN_APPROVED_GUIDES',0));
console.log({ urls: pages.length, records: visibleRecords.length, approved: approved.length, translations: localized.length });
