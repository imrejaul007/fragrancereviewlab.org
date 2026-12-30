import test from 'node:test';
import assert from 'node:assert/strict';
import {checkRelease} from '../lib/release.mjs';

test('health reports only the compiled revision for the configured origin',()=>{
  const origin='https://example.org', sha='a'.repeat(40);
  assert.equal(checkRelease(origin,origin+'/',sha,sha),sha);
  assert.equal(checkRelease(origin,origin,'unknown',undefined),null);
  assert.throws(()=>checkRelease(origin,'https://other.example.org',sha,sha));
  assert.throws(()=>checkRelease(origin,origin,sha,'b'.repeat(40)));
  assert.throws(()=>checkRelease(origin,origin,'unknown',sha));
  assert.throws(()=>checkRelease(origin,origin,'invalid',undefined));
});
