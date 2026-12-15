import test from 'node:test';
import assert from 'node:assert/strict';
import { collectSourceChecks } from '../lib/source-checks.mjs';

const refs = [{url:'https://example.org/guide'}, {url:'https://www.reddit.com/r/example'}];
function form() {
  const f = new FormData();
  f.set('role-0','support');
  f.set('scope-0','Section 2 covers the sample in the specified market.');
  f.set('role-1','anecdote');
  f.set('scope-1','Buyer recollection without independent substantiation.');
  return f;
}
test('source notes bind to the ordered references from the reviewed revision', () => {
  const f = form();
  f.set('url-0','https://example.invalid/replacement');
  assert.deepEqual(collectSourceChecks(refs,f).map(x=>x.url),refs.map(x=>x.url));
  f.delete('scope-1');
  assert.throws(()=>collectSourceChecks(refs,f),/passage/);
});
test('anecdotes and background alone cannot support an approval', () => {
  const f = form();
  f.set('role-0','background');
  assert.throws(()=>collectSourceChecks(refs,f),/support/);
  f.set('role-1','support');
  assert.throws(()=>collectSourceChecks(refs,f),/anecdotal/);
});

test('every reference flagged for follow-up still maps to a guide', async () => {
  const { readFile } = await import('node:fs/promises');
  const read = async key => JSON.parse(await readFile('content/' + key + '.json', 'utf8'));
  const guides = (await Promise.all(['buyers','foundation','specialist'].map(k => read('guides-' + k)))).flat();
  const { urls: flagged, checks } = await read('source-followup');
  assert.deepEqual(checks.map(check => check.url), flagged);
  for (const check of checks) assert.ok(check.note.trim().length >= 30);
  assert.equal(flagged.length,new Set(flagged).size);
  for (const url of flagged) assert.ok(guides.some(g => g.sources.some(s => s.url === url)),url);
});
