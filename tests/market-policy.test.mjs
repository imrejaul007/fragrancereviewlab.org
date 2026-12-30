import test from 'node:test';
import assert from 'node:assert/strict';
import {marketCode,hasMarketEvidence,marketPage,marketPageSize} from '../lib/market-policy.mjs';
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

test('market pages require bounded scalar inputs and retain the final partial page',()=>{
 assert.equal(marketPage(undefined),1);
 assert.equal(marketPage('1257'),1257);
 assert.equal(10051-(marketPage('1257')-1)*marketPageSize,3);
 for(const bad of [null,'','02','0','-1','1.5','1e2',' 2','10000000',['1','2']])
   assert.equal(marketPage(bad),null);
});
