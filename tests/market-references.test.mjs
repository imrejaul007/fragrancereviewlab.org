import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => JSON.parse(readFileSync(new URL('../content/' + name + '.json', import.meta.url), 'utf8'));
const index = read('market-reference-index');
const markets = Object.values(read('country-coverage')).flat();

test('every destination has a registry or a WIPO directory lookup', () => {
  assert.deepEqual(Object.keys(index).sort(), markets.sort());
  for (const [code, refs] of Object.entries(index)) {
    if (code === 'SS') assert.equal(refs.registry, 'https://brs.eservices.gov.ss/');
    else assert.ok(refs.office?.trim(), code);
  }
});

test('WITS links use matched reporting periods and legacy reporter codes', () => {
  const reporters = new Set();
  for (const refs of Object.values(index)) {
    const periods = [refs['330300'], refs['330290']].filter(Boolean);
    assert.equal(!!refs.reporter, !!periods.length);
    if (!refs.reporter) continue;
    assert.match(refs.reporter, /^[A-Z]{3}$/);
    assert.ok(!reporters.has(refs.reporter));
    reporters.add(refs.reporter);
    for (const years of periods) {
      assert.ok(years.length);
      assert.deepEqual(years, [2024,2023].filter(y => years.includes(y)));
    }
  }
  assert.equal(reporters.size, 160);
  assert.equal(index.CD.reporter, 'ZAR');
  assert.equal(index.TL.reporter, 'TMP');
  assert.equal(index.RS.reporter, 'SER');
  assert.deepEqual(index.BT['330300'], [2023]);
  assert.equal(index.SS.reporter, undefined);
});
