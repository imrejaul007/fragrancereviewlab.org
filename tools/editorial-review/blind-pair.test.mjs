import assert from 'node:assert/strict';
import {candidate} from './blind-pair.mjs';
const sample={"method":"paired","batchA":"one","batchB":"two","funding":"fixture","corrections":"desk","notes":[{"reviewer":"one","A":"dry","B":"sweet","independent":true,"lockedBeforeReveal":true},{"reviewer":"two","A":"dry","B":"sweet","independent":true,"lockedBeforeReveal":true}]};
const today='2027-01-01';
const out=candidate({...sample,privateNote:'DO NOT PUBLISH'},today);
assert.ok(out);
assert(!JSON.stringify(out).includes('DO NOT PUBLISH'));
for(const patch of [{notes:Array(2).fill(sample.notes[0])},{funding:''},{notes:sample.notes.map(n=>({...n,lockedBeforeReveal:false}))}])assert.equal(candidate({...sample,...patch},today),null);
for(const bad of [null,{},false])assert.equal(candidate(bad,today),null);
