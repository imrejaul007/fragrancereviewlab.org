import test from 'node:test';
import assert from 'node:assert/strict';
import {marketCode,hasMarketEvidence} from '../lib/market-policy.mjs';
import {readFileSync} from 'node:fs';
const codes=Object.values(JSON.parse(readFileSync(new URL('../content/country-coverage.json',import.meta.url),'utf8'))).flat();
test('all 195 canonical lowercase market segments resolve uniquely',()=>{
 assert.equal(codes.length,195);
 assert.deepEqual(codes.map(c=>marketCode(c.toLowerCase(),codes)),codes);
 for(const c of ['IN','zz','usa','../in','',null])assert.equal(marketCode(c,codes),null);
});
test('market indexing requires real visible evidence plus approval',()=>{
 assert.equal(hasMarketEvidence(false,6),false);
 assert.equal(hasMarketEvidence(true,0),false);
 assert.equal(hasMarketEvidence(true,'2'),true);
 assert.equal(hasMarketEvidence(false,0),false);
});
