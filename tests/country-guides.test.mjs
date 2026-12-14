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

test('product evaluation pathways cover every category and resolve to guide records',()=>{
 const types=load('product-research-types');
 const catalog=readFileSync(new URL('../lib/catalog.ts',import.meta.url),'utf8');
 const categoryLiteral=catalog.match(/export const categories=(\[[^\]]+\])/)[1];
 const categories=JSON.parse(categoryLiteral.replace(/'/g,'"'));
 assert.equal(new Set(types.map(t=>t.id)).size,types.length);
 assert.deepEqual([...new Set(types.map(t=>t.category))].sort(),categories.sort());
 for(const t of types){
  assert.ok(guides.some(g=>g.slug===t.guide),t.id);
  assert.ok(t.title&&t.question&&t.aliases.length,t.id);
  assert.equal(new Set(t.aliases).size,t.aliases.length);
 }
});
test('localized buyer checklists resolve to existing languages and source guides',()=>{
 const locales=load('locales'),checks=load('localized-buyer-checklists');
 assert.deepEqual(checks.map(c=>c.locale).sort(),locales.map(l=>l.locale).sort());
 for(const c of checks){
  assert.ok(guides.some(g=>g.slug===c.sourceGuide),c.locale);
  assert.equal(c.status,'translation draft');
  assert.equal(c.checks.length,4);
 }
});
