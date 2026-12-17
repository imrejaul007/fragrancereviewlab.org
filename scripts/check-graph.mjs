// Crawl ordinary public hyperlinks from home on the isolated, empty CI build.
import assert from 'node:assert/strict';
const base = 'http://127.0.0.1:3000';
const seen = new Set(['/']);
const { readFile } = await import('node:fs/promises');
const map = JSON.parse(await readFile('content/country-guide-map.json','utf8'));
let guideCount = 0;
for (const group of ['buyers', 'specialist', 'foundation'])
  guideCount += JSON.parse(await readFile('content/guides-' + group + '.json','utf8')).length;
// Allow one canonical URL per guide; keep a fixed separate budget for other routes.
const maxUrls = 600 + Math.max(0, guideCount - 133);
let queue = ['/'],
  html = 0,
  noindex = 0;
while (queue.length) {
  const group = queue.splice(0, 5);
  await Promise.all(
    group.map(async (path) => {
      const response = await fetch(base + path, { redirect: 'manual' });
      assert.equal(response.status, 200, path);
      if (!response.headers.get('content-type')?.includes('text/html')) return;
      const body = await response.text();
      html++;
      const excluded = body.match(/<meta [^>]*name="robots"[^>]*noindex/);
      if (excluded) noindex++;
      if (path.includes('?'))
        assert.ok(excluded, path + ' should be excluded from search');
      assert.equal((body.match(/<h1[ >]/g) ?? []).length, 1, path);
      for (const match of body.matchAll(/<a [^>]*href="([^"]+)"/g)) {
        const url = new URL(match[1].replaceAll('&amp;', '&'), base + path);
        const next = url.pathname + url.search;
        if (url.origin !== base || seen.has(next)) continue;
        seen.add(next);
        queue.push(next);
        assert.ok(seen.size < maxUrls, 'Too many public URLs at ' + next);
      }
    }),
  );
}
assert.equal([...seen].filter(x=>/^\/markets\/[a-z]{2}$/.test(x)).length,195,'All canonical market profiles reachable');
assert.equal(
  [...seen].filter((x) => x.startsWith('/guides/')).length,
  guideCount,
  'All guide drafts should be reachable',
);
for (const key of [
  '/product-types',
  '/industry-associations',
  '/methodology',
  '/product-research',
  '/sources',
])
  assert.ok(seen.has(key), key);
const queries = [...seen].filter((x) => x.includes('?')).length;
assert.ok(queries < 250, 'Filter URLs must remain bounded independently of guide count');
for (const [code, slug] of Object.entries(map)) {
  const body = await (await fetch(base + '/guides/' + slug)).text();
  assert.ok(body.includes('href="/markets/' + code.toLowerCase() + '"'), slug + ' missing canonical market link');
  assert.ok(!body.includes('href="/research-questions?country=' + code + '"'), slug + ' exposes unnecessary filter link');
}
console.log(
  'Link graph',
  JSON.stringify({ urls: seen.size, queries, html, noindex }),
);
