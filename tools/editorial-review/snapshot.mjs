// Node 24. Run at repository root with private paths on encrypted storage.
// node tools/editorial-review/snapshot.mjs source.sqlite new-copy.sqlite
// For recovery, reverse the source and target roles, using a NEW target.
// Check the restored database before switching the desk. Apply the same
// access and retention rules to backups as to live files. Credentials are separate.
import { DatabaseSync, backup } from 'node:sqlite'
import { openSync,closeSync,realpathSync,statSync,unlinkSync } from 'node:fs'
import { relative,resolve,dirname,basename,join } from 'node:path'
process.umask(0o077)
const [src,dest]=process.argv.slice(2)
if(!src||!dest)throw Error('Supply source and new destination paths')
const source=realpathSync(src),folder=realpathSync(dirname(resolve(dest)))
const target=join(folder,basename(dest))
if(![source,target].every(p=>relative(process.cwd(),p).startsWith('../'))||(statSync(folder).mode&0o077))throw Error('Use an owner-only destination folder outside the checkout')
function verify(db){
 if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Database integrity check failed')
 const desks=db.prepare('SELECT desk FROM account').all()
 if(desks.length!==1||desks[0].desk!=='blind-pair.mjs')throw Error('Wrong desk')
 db.prepare('SELECT id,author,state,body FROM entries LIMIT 0').all()
 db.prepare('SELECT id,actor,event,at FROM log LIMIT 0').all()
}
const db=new DatabaseSync(source,{readOnly:true})
let created=false
try{
 verify(db)
 closeSync(openSync(target,'wx',0o600));created=true
 await backup(db,target)
 const copy=new DatabaseSync(target,{readOnly:true})
 try{verify(copy)}finally{copy.close()}
 console.log('Verified private copy')
}catch(err){
 if(created)unlinkSync(target)
 throw err
}finally{db.close()}
