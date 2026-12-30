// Node 24. Local, single-operator review queue. No network or automatic publication.
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {resolve,relative} from 'node:path'
import {candidate} from './blind-pair.mjs'
process.umask(0o077)
const [path,action,id,actor]=process.argv.slice(2)
function requireThat(ok,message){if(!ok)throw Error(message)}
requireThat(path&&relative(process.cwd(),resolve(path)).startsWith('../'),'Use a private database outside the checkout and run from the repository root')
const db=new DatabaseSync(resolve(path))
db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS entries(id TEXT PRIMARY KEY,author TEXT,body TEXT,state TEXT);
 CREATE TABLE IF NOT EXISTS log(id TEXT,actor TEXT,event TEXT,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS account(desk TEXT PRIMARY KEY);`)
db.prepare("INSERT INTO account SELECT ? WHERE NOT EXISTS (SELECT 1 FROM account)").run('blind-pair.mjs')
requireThat(db.prepare('SELECT desk FROM account').get().desk==='blind-pair.mjs','Wrong desk database')
const day=new Date().toISOString().slice(0,10)
function project(body){
 const row=JSON.parse(body)
 const result=candidate(row,day)
 if(!result||result.lastWeek>day)return null
 return result
}
const show=x=>console.log(JSON.stringify(x,null,2))
db.exec('BEGIN IMMEDIATE')
try{
 if(action==='list')show(db.prepare('SELECT id,author,state FROM entries ORDER BY id').all())
 else if(action==='log')show(db.prepare('SELECT * FROM log ORDER BY rowid').all())
 else if(action==='export'){
  const items=[],held=[]
  for(const row of db.prepare("SELECT * FROM entries WHERE state='approved' ORDER BY id").all()){
   const data=project(row.body)
   if(data)items.push({id:row.id,data});else held.push(row.id)
  }
  show({day,items,held})
 }else{
  requireThat(/^[A-Za-z0-9_-]{1,64}$/.test(id||'')&&/^[A-Za-z0-9_-]{1,64}$/.test(actor||''),'Supply record and operator IDs')
  const prior=db.prepare('SELECT * FROM entries WHERE id=?').get(id)
  if(action==='submit'){
   const body=readFileSync(0,'utf8')
   requireThat(!prior&&project(body),'Duplicate or invalid submission')
   db.prepare("INSERT INTO entries VALUES(?,?,?,'pending')").run(id,actor,body)
  }else if(action==='review'){
   requireThat(prior?.state==='pending','Expected a pending submission')
   show(project(prior.body))
  }else if(action==='approve'){
   requireThat(prior?.state==='pending'&&prior.author.toLowerCase()!==actor.toLowerCase()&&project(prior.body),'Approval requires a current record and another reviewer')
   requireThat(db.prepare("SELECT 1 FROM log WHERE id=? AND actor=? AND event='review'").get(id,actor),'Review this record before approval')
   db.prepare("UPDATE entries SET state='approved' WHERE id=?").run(id)
  }else if(action==='withdraw'){
   requireThat(prior&&prior.state!=='withdrawn','No active record')
   db.prepare("UPDATE entries SET state='withdrawn',body=NULL WHERE id=?").run(id)
  }else throw Error('Unknown command')
  db.prepare('INSERT INTO log(id,actor,event) VALUES(?,?,?)').run(id,actor,action)
 }
 db.exec('COMMIT')
}catch(e){db.exec('ROLLBACK');throw e}
finally{db.close()}
