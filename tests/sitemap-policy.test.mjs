import test from 'node:test';
import assert from 'node:assert/strict';
import {baseOffset,baseShardNames,capacity} from '../lib/sitemap-policy.mjs';

test('base sitemap shards cover every URL once at capacity boundaries',()=>{
  for(const count of [1,49999,50000,50001,100000,100001]){
    const names=baseShardNames(count);
    assert.equal(names[0],'base');
    let consumed=0;
    for(const name of names){
      assert.equal(baseOffset(name+'.xml'),consumed);
      consumed+=Math.min(capacity,count-consumed);
    }
    assert.equal(consumed,count);
    assert.equal(names.length,Math.ceil(count/capacity));
  }
  for(const file of ['base-0.xml','base-01.xml','base-50000.xml','base-1Xxml','0.xml'])
    assert.equal(baseOffset(file),null);
  assert.throws(()=>baseShardNames(capacity*capacity+1));
});
