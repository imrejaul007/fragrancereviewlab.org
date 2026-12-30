import test from 'node:test';
import assert from 'node:assert/strict';
import {phaseInventory} from '../lib/phase-inventory.mjs';

test('phase inventory separates absent tables from zero counts and only reads known tables',async()=>{
 const queries=[];
 const client={query:async sql=>{
   queries.push(sql);
   return {rows:[{n:sql.endsWith('.accounts')?'2':'0',private:'hidden'}]};
 }};
 const {counts,phases}=await phaseInventory(client,new Set(['accounts','source_observations','unrelated']));
 assert.deepEqual(counts,{accounts:'2',source_observations:'0'});
 assert.equal(queries.length,2);
 assert.ok(queries.every(q=>q.startsWith('SELECT count(*)::text AS n FROM public.')));
 assert.deepEqual(phases.map(p=>p.phase),Array.from({length:15},(_,i)=>i));
 assert.deepEqual(phases[1].missing,['reviewer_recusals']);
 assert.deepEqual(phases[2].empty,['source_observations']);
 assert.deepEqual(phases[7].empty,['source_observations']);
 assert.ok(phases.every(p=>p.verify && !('approved' in p)));
});
