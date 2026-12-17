// Trusted database owner only. Caller owns one transaction; no secrets in receipts.
import {openEvidence,sealEvidence} from './vault-crypto.mjs';
import {numericId} from './evidence-policy.mjs';

export async function assertVaultOwner(c){
 const {rows:[r]}=await c.query(`SELECT current_database()='fragrance_review_lab' AND
  d.datdba=(SELECT oid FROM pg_roles WHERE rolname=current_user) AS allowed
  FROM pg_database d WHERE datname=current_database()`);
 if(!r?.allowed)throw Error('Dedicated FRL database owner required');
}
function validRef(ref){
 if(typeof ref!=='string'||!(/^[A-Za-z0-9_-]{6,64}$/).test(ref))throw Error('Opaque authorization case required');
 return ref;
}
function validKey(key){
 if(!Buffer.isBuffer(key)||key.length!==32)throw Error('32-byte key required');
}
// Fetch at most one bounded encrypted PDF at a time. An apply is atomic across all
// files; a bad key, altered row or database failure aborts the caller's transaction.
export async function inspectOrRotate(c,{oldKey,nextKey,apply=false,caseRef}){
 await assertVaultOwner(c);
 validKey(oldKey);
 if(nextKey!==undefined){
  validKey(nextKey);
  if(oldKey.equals(nextKey))throw Error('Next key must differ');
 }
 if(apply){
  if(!nextKey)throw Error('Replacement key required');
  validRef(caseRef);
  await c.query('LOCK TABLE evidence_files IN ACCESS EXCLUSIVE MODE');
 }
 let after='0',checked=0;
 while(true){
  const {rows:[r]}=await c.query('SELECT * FROM evidence_files WHERE id>$1 ORDER BY id LIMIT 1',[after]);
  if(!r)break;
  const bytes=openEvidence(r,oldKey);
  try{
   if(apply){
    const sealed=sealEvidence(bytes,nextKey,r.observation_id,r.uploader_id);
    if(sealed.sha256!==r.sha256||sealed.bytes!==r.bytes)throw Error('Evidence integrity mismatch');
    const verification=openEvidence({...r,...sealed},nextKey);
    try{if(!verification.equals(bytes))throw Error('Replacement verification failed')}finally{verification.fill(0)}
    const res=await c.query('UPDATE evidence_files SET key_id=$2,nonce=$3,tag=$4,ciphertext=$5 WHERE id=$1',
      [r.id,sealed.key_id,sealed.nonce,sealed.tag,sealed.ciphertext]);
    if(res.rowCount!==1)throw Error('Concurrent file change');
   }
  }finally{bytes.fill(0)}
  checked++;after=r.id;
 }
 if(apply)await c.query("INSERT INTO audit_events(action,subject) VALUES('vault-key-rotated',$1)",['vault-change:'+caseRef]);
 return {checked,rotated:apply?checked:0};
}

export function disposalInput(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Disposal request required');
 const {file,sha256,editor,reviewer,caseRef,authorized,holdCleared,dependenciesReviewed}=input;
 for(const id of [file,editor,reviewer])numericId(id);
 if(String(editor)===String(reviewer))throw Error('Distinct editor and reviewer required');
 if(typeof sha256!=='string'||!(/^[a-f0-9]{64}$/).test(sha256))throw Error('Exact private digest required');
 validRef(caseRef);
 if(authorized!==true||holdCleared!==true||dependenciesReviewed!==true)throw Error('Retention, hold and downstream approval required');
 return {file,sha256,editor,reviewer,caseRef};
}
// Operator attests that the two named staff authorized this exact disposal under
// the verified retention policy. The account checks do not authenticate signatures.
export async function disposeEvidence(c,input,{apply=false}={}){
 await assertVaultOwner(c);
 const d=disposalInput(input);
 if(apply)await c.query('LOCK TABLE evidence_files IN ACCESS EXCLUSIVE MODE');
 const {rows:[r]}=await c.query(`SELECT f.id,f.observation_id,f.sha256
   FROM evidence_files f JOIN source_observations o ON o.id=f.observation_id
   JOIN accounts e ON e.id=$2 AND e.role='editor' AND e.closed_at IS NULL
   JOIN accounts v ON v.id=$3 AND v.role='reviewer' AND v.closed_at IS NULL
   WHERE f.id=$1 AND EXISTS(SELECT 1 FROM source_decisions w WHERE w.observation_id=o.id AND w.stage='withdraw' AND w.outcome='withdrawn')
   AND NOT EXISTS(SELECT 1 FROM reviewer_recusals x WHERE x.reviewer_id=v.id AND x.company_id=o.company_id)`,
   [d.file,d.editor,d.reviewer]);
 if(!r||r.sha256!==d.sha256)throw Error('Exact withdrawn evidence and eligible independent reviewers required');
 if(apply){
  await c.query('INSERT INTO evidence_disposals(file_id,observation_id,editor_id,reviewer_id,case_ref) VALUES($1,$2,$3,$4,$5)',
   [r.id,r.observation_id,d.editor,d.reviewer,d.caseRef]);
  const result=await c.query('DELETE FROM evidence_files WHERE id=$1 AND sha256=$2',[r.id,d.sha256]);
  if(result.rowCount!==1)throw Error('Concurrent file change');
  await c.query("INSERT INTO audit_events(action,subject) VALUES('evidence-file-disposed',$1)",['evidence-file:'+r.id]);
 }
 return {eligible:1,disposed:apply?1:0};
}
