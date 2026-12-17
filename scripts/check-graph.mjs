// Crawl ordinary public hyperlinks from home on the isolated, empty CI build.
import assert from 'node:assert/strict';
const base = 'http://127.0.0.1:3000';
const seen = new Set(['/']);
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
        assert.ok(seen.size < 600, 'Too many filter combinations at ' + next);
      }
    }),
  );
}
const { readFile } = await import('node:fs/promises');
let guideCount = 0;
for (const group of ['buyers', 'specialist', 'foundation'])
  guideCount += JSON.parse(
    await readFile('content/guides-' + group + '.json', 'utf8'),
  ).length;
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
console.log(
  'Link graph',
  JSON.stringify({ urls: seen.size, queries, html, noindex }),
);
