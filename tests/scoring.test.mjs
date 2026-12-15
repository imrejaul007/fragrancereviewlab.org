import test from 'node:test';
import assert from 'node:assert/strict';
import { score, weights } from '../lib/scoring.mjs';
const full = Object.fromEntries(
  Object.keys(weights).map((k) => [
    k,
    {
      verified: true,
      evidenceId: 'test-' + k,
      score: 90,
      rationale: 'Detailed independent evidence for ' + k,
    },
  ]),
);
test('weights total 100', () =>
  assert.equal(
    Object.values(weights).reduce((a, b) => a + b, 0),
    100,
  ));
test('no fabricated score', () => assert.equal(score({}).score, null));
test('fully evidenced score', () =>
  assert.deepEqual(score(full), { score: 90, coverage: 100, status: 'rated' }));
test('conflict and safety block rating', () => {
  assert.equal(score(full, { conflict: true }).score, null);
  assert.equal(score(full, { safetyConcern: true }).score, null);
});
test('critical missing evidence blocks rating', () =>
  assert.equal(
    score({ ...full, testing: { verified: true, score: 90 } }).score,
    null,
  ));
test('one source cannot inflate every criterion', () => {
  const repeated = Object.fromEntries(
    Object.entries(full).map(([k, v]) => [k, { ...v, evidenceId: '1' }]),
  );
  assert.equal(score(repeated).score, null);
  assert.equal(score(repeated).coverage, 0);
  assert.equal(
    score({ ...full, testing: { ...full.testing, rationale: '' } }).score,
    null,
  );
});
