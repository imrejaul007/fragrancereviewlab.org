import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLeads} from '../lib/lead-import.mjs';
const base={name:'Example Supplier',country:'IN',role:'wholesaler',website:'https://www.example.org/',source:'https://example.org/listing',observed:'2025-01-01',scope:'Source listing says wholesale activity; identity unverified.'};
const parse=rows=>parseLeads(JSON.stringify(rows),['IN','AE'],[],'2025-02-01');
test('dedupe normalization, not merging different countries or domains',()=>{
 const rows=parse([base,{...base,name:'EXAMPLE SUPPLIER',website:'https://example.org/path'}, {...base,country:'AE'}, {...base,website:'https://different.org'}]);
 assert.equal(rows[0].key,rows[1].key);
 assert.notEqual(rows[0].key,rows[2].key);
 assert.notEqual(rows[0].key,rows[3].key);
 assert.equal(parseLeads(JSON.stringify([base]),['IN'],[{name:'Example Supplier',website:'https://example.org',country:null,key:'existing'}],'2025-02-01')[0].key,'existing');
});
test('invalid batches and unverifiable input rejected',()=>{
 for(const row of [{...base,country:'ZZ'},{...base,source:'http://example.org'},{...base,source:'https://example.org/?token=private'},{...base,observed:'2025-01-32'},{...base,observed:'2025-03-01'},{...base,score:100},{...base,scope:'short'},{...base,role:'unknown'}])
   assert.throws(()=>parse([row]));
 assert.throws(()=>parse([]));
 assert.throws(()=>parse(Array(51).fill(base)));
});
