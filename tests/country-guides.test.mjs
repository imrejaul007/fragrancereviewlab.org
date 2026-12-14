import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=name=>JSON.parse(readFileSync(new URL('../content/'+name+'.json',import.meta.url),'utf8'));
const guides=['guides-foundation','guides-buyers','guides-specialist'].flatMap(load);
const countries=Object.values(load('country-coverage')).flat();
const map=load('country-guide-map');
test('country guide mapping resolves to unique sourced drafts or reviewed revisions',()=>{
 assert.equal(new Set(guides.map(g=>g.slug)).size,guides.length);
 assert.equal(new Set(Object.values(map)).size,Object.keys(map).length);
 for(const [code,slug] of Object.entries(map)){
  assert.ok(countries.includes(code),code);
  const g=guides.find(x=>x.slug===slug);
  assert.ok(g,slug);
  assert.equal(g.category,'Country buyer research');
  assert.ok(g.summary&&g.method&&g.limits&&g.question&&g.answer,slug);
  assert.ok(g.sources.length,slug);
  for(const s of g.sources)assert.equal(new URL(s.url).protocol,'https:');
 }
});
test('every country buyer guide is mapped',()=>{
 assert.deepEqual(guides.filter(g=>g.category==='Country buyer research').map(g=>g.slug).sort(),Object.values(map).sort());
});

test('all country intent clusters resolve to existing educational guides',()=>{
 const intents=load('research-intents');
 assert.equal(new Set(intents.map(i=>i.id)).size,intents.length);
 assert.equal(new Set(countries).size,countries.length);
 for(const i of intents){assert.ok(guides.some(g=>g.slug===i.guide),i.id);assert.ok(i.question.includes('{country}'));}
 assert.equal(countries.length,195);
 assert.equal(intents.length,20);
});
