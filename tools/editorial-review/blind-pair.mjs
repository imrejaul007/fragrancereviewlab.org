// Offline editorial check. A candidate still requires human review.
const filled=x=>typeof x==='string'&&x.trim().length>0;
const date=x=>filled(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const source=x=>{try{const url=new URL(x);return url.protocol==='https:'&&!url.username&&!url.password}catch{return false}};
function project(r){
 if(!['method','batchA','batchB','funding','corrections'].every(k=>filled(r[k]))||r.batchA.trim()===r.batchB.trim()||!Array.isArray(r.notes)||r.notes.length!==2)return null;
 const reviewers=new Set();
 for(const n of r.notes){
  if(!n||!filled(n.reviewer)||!filled(n.A)||!filled(n.B)||n.lockedBeforeReveal!==true||n.independent!==true)return null;
  reviewers.add(n.reviewer.trim().toLowerCase())
 }
 if(reviewers.size!==2)return null;
 return {method:r.method,funding:r.funding,corrections:r.corrections,observations:r.notes.map(({A,B})=>({A,B}))}
}
export function candidate(input,asOf){
 if(!input||typeof input!=='object')return null;
 return project(input,asOf);
}
