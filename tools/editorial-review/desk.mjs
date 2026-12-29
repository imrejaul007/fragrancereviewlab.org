// Private local desk for Node 24. Run from the repository root:
// node tools/editorial-review/desk.mjs /absolute/private/records.sqlite /absolute/private/accounts.json
// Accounts JSON is an array of {name,role,key}. Use author and reviewer roles, distinct
// random keys (openssl rand -hex 32) and owner-only files outside the repository.
// Use one database and separate credentials per desk. Do not expose or proxy this port.
// Anyone with filesystem access to the database can also use the original CLI directly.
import {createServer} from 'node:http'
import {readFileSync,statSync,realpathSync} from 'node:fs'
import {resolve,relative,dirname} from 'node:path'
import {timingSafeEqual} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
function authorize(accounts,token,action,id,record,compare){
 if(!Array.isArray(accounts)||accounts.length<2||typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))throw Error('Access denied')
 const ids=new Set(),keys=new Set()
 let user
 for(const account of accounts){
  const {name,role,key}=account
  if(typeof name!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(name)||!['author','reviewer'].includes(role)||typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)||ids.has(name.toLowerCase())||keys.has(key))throw Error('Invalid configuration')
  ids.add(name.toLowerCase());keys.add(key)
  if(compare(token,key))user=account
 }
 if(!user||!['list',...(user.role==='author'?['submit']:['review','approve','withdraw','export','log'])].includes(action))throw Error('Access denied')
 if(['list','export','log'].includes(action))id='all'
 if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(id))throw Error('Invalid ID')
 if(action==='submit'&&(!record||typeof record!=='object'||Array.isArray(record)))throw Error('Record required')
 return {args:[action,id,user.name],input:action==='submit'?JSON.stringify(record):''}
}
const html="<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Private editorial desk</title>\n<style>[hidden]{display:none!important}body{max-width:800px;margin:5vh auto;padding:0 5%;background:#faf8f2;color:#123834;font:17px/1.6 system-ui}h1{font:clamp(32px,6vw,56px) Georgia}label{display:block;margin:16px 0}input,textarea,select,button{box-sizing:border-box;width:100%;font:inherit;padding:10px;border:1px solid #768b83}button{background:#123834;color:white;cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere}small{letter-spacing:2px}</style>\n<small>PRIVATE • LOCAL REVIEW</small><h1>Editorial desk</h1>\n<p>Submit a single JSON record or inspect a pending record by ID. Approval requires a separate reviewer. Export shows eligible records on this device.</p>\n<form autocomplete=\"off\"><label>Personal access key<input type=\"password\" required id=\"key\"></label><label>Action<select id=\"action\"><option>list</option><option>submit</option><option>review</option><option>approve</option><option>export</option><option>withdraw</option><option>log</option></select></label><label>Record ID<input id=\"rid\"></label><label>Record JSON for submission<textarea rows=\"6\" id=\"record\" spellcheck=\"false\"></textarea></label><button>Run action</button></form>\n<button hidden id=\"save\" type=\"button\">Download approved export</button><pre role=\"status\" id=\"result\"></pre><button id=\"clear\">Clear private data</button><script src=\"/client.js\"></script></html>"
const client="const get=id=>document.getElementById(id)\nconst form=document.querySelector('form')\nconst submit=form.querySelector('button')\nlet pending\nfunction clearResult(){\n get('save').hidden=true\n get('result').textContent=''\n}\nfunction fields(){\n const action=get('action').value\n for(const [key,active] of [['rid',['submit','approve','withdraw','review'].includes(action)],['record',action==='submit']]){\n  get(key).required=active\n  get(key).disabled=!active\n  get(key).parentElement.hidden=!active\n }\n}\nfunction clear(){\n if(pending)pending.abort()\n form.reset()\n clearResult()\n fields()\n}\nget('clear').onclick=clear\nwindow.addEventListener('pagehide',clear)\nform.oninput=()=>{clearResult();fields()}\nget('save').onclick=()=>{\n if(get('save').hidden)return\n const link=document.createElement('a')\n link.href=URL.createObjectURL(new Blob([get('result').textContent],{type:'application/json'}))\n link.download='approved-'+new Date().toISOString().slice(0,10)+'.json'\n link.click()\n setTimeout(()=>URL.revokeObjectURL(link.href),3000)\n}\nfields()\nform.onsubmit=async event=>{\n event.preventDefault()\n if(pending)return\n const action=get('action').value,id=get('rid').value.trim()\n if(['approve','withdraw'].includes(action)&&!confirm(action+' '+id+'?'))return\n clearResult()\n const request=pending=new AbortController()\n form.inert=true\n submit.disabled=true\n get('result').textContent='Working…'\n try{\n  const body=JSON.stringify({action,id,record:action==='submit'?JSON.parse(get('record').value):null})\n  const response=await fetch('/queue',{method:'POST',signal:request.signal,headers:{'Content-Type':'application/json',Authorization:'Bearer '+get('key').value},body})\n  const text=await response.text()\n  if(request.signal.aborted)return\n  get('result').textContent=text\n  if(response.ok&&action==='export'&&Array.isArray(JSON.parse(text).items))get('save').hidden=false\n }catch(err){\n  if(!request.signal.aborted)get('result').textContent='Check the record JSON and desk connection.'\n }finally{\n  pending=null\n  submit.disabled=false\n  form.inert=false\n }\n}"
const [database,accounts]=process.argv.slice(2)
const host='127.0.0.1:'+Number(process.env.DESK_PORT||8787)
const outside=p=>relative(process.cwd(),p).startsWith('../')
if(!database||!accounts||!outside(resolve(database))||!outside(realpathSync(dirname(database)))||!outside(realpathSync(accounts)))throw Error('Use private paths outside the repository')
function credentials(){
 if(statSync(accounts).mode&0o077)throw Error('Set accounts permissions to 600')
 return JSON.parse(readFileSync(accounts,'utf8'))
}
credentials()
createServer(async(req,res)=>{
 const send=(status,msg,type='text/plain')=>{
 res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"})
 res.end(msg)
 }
 if(req.headers.host!==host)return send(403,'Wrong host')
 if(req.method==='GET'&&req.url==='/')return send(200,html,'text/html')
 if(req.method==='GET'&&req.url==='/client.js')return send(200,client,'text/javascript')
 if(req.method!=='POST'||req.url!=='/queue'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return send(403,'Invalid request')
 try{
 const chunks=[];let size=0
 for await(const chunk of req){size+=chunk.length;if(size>65536)return send(413,'Record too large');chunks.push(chunk)}
 const {action,id,record}=JSON.parse(Buffer.concat(chunks).toString())
 const token=req.headers.authorization?.match(/^Bearer ([0-9a-f]{64})$/)?.[1]
 const {args,input}=authorize(credentials(),token,action,id,record,(a,b)=>timingSafeEqual(Buffer.from(a),Buffer.from(b)))
 const result=spawnSync(process.execPath,[fileURLToPath(new URL('./queue.mjs',import.meta.url)),resolve(database),...args],{input,encoding:'utf8',timeout:10000,maxBuffer:4194304})
 if(result.error)return send(503,'Check the queue log before retrying.')
 if(result.status!==0)return send(422,'Check the record, its current state and reviewer independence.')
 return send(200,result.stdout||'Saved.')
 }catch{return send(403,'Check credentials, role and request.')}
}).listen(Number(host.split(':')[1]),'127.0.0.1',()=>console.log('http://'+host))
