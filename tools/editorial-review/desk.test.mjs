// Run from repository root with Node 24: node --test tools/editorial-review/desk.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {createServer} from 'node:net'
test('local queue lifecycle and operator boundary',{timeout:30000},async t=>{
 const dir=mkdtempSync(join(tmpdir(),'review-test-'))
 const accounts=join(dir,'accounts.json')
 const users=['author','reviewer'].map(role=>({name:role,role,key:randomBytes(32).toString('hex')}))
 writeFileSync(accounts,JSON.stringify(users),{mode:0o600})
 const socket=createServer().listen(0,'127.0.0.1')
 await once(socket,'listening')
 const port=socket.address().port
 await new Promise(resolve=>socket.close(resolve))
 const origin='http://127.0.0.1:'+port
 const worker=spawn(process.execPath,[fileURLToPath(new URL('./desk.mjs',import.meta.url)),join(dir,'test.sqlite'),accounts],{env:{...process.env,DESK_PORT:String(port)},stdio:['ignore','pipe','inherit']})
 t.after(()=>{worker.kill();rmSync(dir,{recursive:true,force:true})})
 await Promise.race([once(worker.stdout,'data'),once(worker,'exit').then(()=>{throw Error('Desk stopped')})])
 const record={"method":"blind","batchA":"1","batchB":"2","funding":"test","corrections":"test","notes":[{"reviewer":"a","A":"test","B":"test","lockedBeforeReveal":true,"independent":true},{"reviewer":"b","A":"test","B":"test","lockedBeforeReveal":true,"independent":true}]}
 async function call(index,action,status=200,site=origin){
 const res=await fetch(origin+'/queue',{method:'POST',headers:{Origin:site,'Content-Type':'application/json',Authorization:'Bearer '+(users[index]?.key||'invalid')},body:JSON.stringify({action,id:'trial',record})})
 const text=await res.text()
 assert.equal(res.status,status,text)
 return text
 }
 await call(2,'list',403)
 await call(0,'submit',403,'http://example.org')
 await call(1,'submit',403)
 await call(0,'submit')
 await call(0,'approve',403)
 await call(1,'review')
 assert.equal(JSON.parse(await call(1,'export')).items.length,0)
 await call(1,'approve')
 assert.equal(JSON.parse(await call(1,'export')).items.length,1)
 await call(1,'withdraw')
 assert.equal(JSON.parse(await call(1,'export')).items.length,0)
 assert.deepEqual(JSON.parse(await call(1,'log')).map(x=>x.event),['submit','review','approve','withdraw'])
})