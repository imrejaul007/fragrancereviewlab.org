import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const guides = [
  'guides-foundation',
  'guides-buyers',
  'guides-specialist',
].flatMap((name) =>
  JSON.parse(
    readFileSync(
      new URL('../content/' + name + '.json', import.meta.url),
      'utf8',
    ),
  ),
);
test('guides have distinct valid slugs and complete educational fields', () => {
  assert.equal(new Set(guides.map((g) => g.slug)).size, guides.length);
  for (const g of guides) {
    assert.match(g.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    for (const k of [
      'title',
      'summary',
      'method',
      'limits',
      'question',
      'answer',
    ])
      assert.ok(g[k].length > 10, g.slug + ': ' + k);
    assert.equal(g.status, 'draft educational guidance');
    for (const s of g.sources) assert.equal(new URL(s.url).protocol, 'https:');
  }
});
test('global navigation contains 195 unique two-letter codes', () => {
  const codes = Object.values(
    JSON.parse(
      readFileSync(
        new URL('../content/country-coverage.json', import.meta.url),
        'utf8',
      ),
    ),
  ).flat();
  assert.equal(codes.length, 195);
  assert.equal(new Set(codes).size, 195);
  for (const code of codes) assert.match(code, /^[A-Z]{2}$/);
});

test('research templates are unique and contain evidence fields', () => {
  const t = JSON.parse(
    readFileSync(
      new URL('../content/research-templates.json', import.meta.url),
      'utf8',
    ),
  );
  assert.equal(new Set(t.map((x) => x.slug)).size, t.length);
  for (const x of t) assert.ok(x.fields.length >= 6, x.slug);
});
test('each educational draft lists sources and has a standalone answer', () => {
  for (const guide of guides) {
    assert.ok(guide.sources.length > 0, guide.slug);
    assert.ok(guide.answer.trim().split(/\s+/).length > 5, guide.slug);
  }
});
