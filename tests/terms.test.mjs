import test from 'node:test';
import assert from 'node:assert/strict';
import { matches, positivePage, searchPattern } from '../lib/terms.mjs';
import { validateOrigin } from '../lib/site.mjs';
test('buyer spellings resolve while preserving other terms', () => {
  for (const [a, b] of [
    ['oudh', 'oud'],
    ['oud', 'زيت العود'],
    ['bakhour', 'bakhoor'],
    ['café', 'cafe'],
  ])
    assert.ok(matches(a, b));
  assert.equal(matches('oud', 'oud testing'), false);
  assert.ok(matches('supplier identity verified', 'verified supplier'));
  assert.equal(positivePage('-1'), 1);
  assert.equal(positivePage('2'), 2);
  assert.equal(searchPattern('a.b')[0], 'a\\.b');
});
test('origin rejects non-HTTPS public sites and path fragments', () => {
  assert.equal(validateOrigin('https://example.org/'), 'https://example.org');
  for (const bad of [
    'ftp://localhost',
    'http://example.org',
    'https://example.org/path',
    'https://user@example.org',
  ])
    assert.throws(() => validateOrigin(bad));
});
test('guide and directory queries normalize multi-word Arabic and accents before tokenizing', () => {
  for (const phrase of ['زيت   العود', 'عود', 'oudh']) {
    assert.deepEqual(searchPattern(phrase), searchPattern('oud'));
    assert.ok(matches('oud', phrase));
  }
  assert.deepEqual(searchPattern('Café بخور'), searchPattern('cafe bakhoor'));
  assert.equal(matches('وعود', 'oud'), false);
});
