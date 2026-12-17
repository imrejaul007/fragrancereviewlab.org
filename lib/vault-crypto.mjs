import {createCipheriv,createDecipheriv,createHash,randomBytes} from 'node:crypto';
export const maxEvidenceBytes=2*1024*1024;
export function keyFromEnv(raw=process.env.FRL_EVIDENCE_KEY){
  if(typeof raw!=='string'||!/^[a-f0-9]{64}$/i.test(raw))throw Error('Separate 256-bit evidence key required');
  return Buffer.from(raw,'hex');
}
export const vaultReady=()=>process.env.FRL_EVIDENCE_VAULT_ENABLED==='true'&&/^[a-f0-9]{64}$/i.test(process.env.FRL_EVIDENCE_KEY??'');
export const uploadsReady=()=>vaultReady()&&process.env.FRL_EVIDENCE_UPLOADS_ENABLED==='true';
const sha=b=>createHash('sha256').update(b).digest('hex');
function aad(observation,uploader,digest){ return Buffer.from('frl-evidence-v1:'+observation+':'+uploader+':'+digest); }
export function sealEvidence(bytes,key,observation,uploader){
  if(!Buffer.isBuffer(bytes)||bytes.length<5||bytes.length>maxEvidenceBytes||bytes.subarray(0,5).toString()!=='%PDF-')
    throw Error('Bounded PDF evidence required');
  const sha256=sha(bytes),nonce=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,nonce);
  cipher.setAAD(aad(observation,uploader,sha256));
  const ciphertext=Buffer.concat([cipher.update(bytes),cipher.final()]);
  return {sha256,key_id:sha(key).slice(0,16),bytes:bytes.length,nonce,tag:cipher.getAuthTag(),ciphertext};
}
export function openEvidence(row,key){
  if(row.key_id!==sha(key).slice(0,16))throw Error('Evidence key mismatch');
  const d=createDecipheriv('aes-256-gcm',key,row.nonce);
  d.setAAD(aad(row.observation_id,row.uploader_id,row.sha256));
  d.setAuthTag(row.tag);
  const bytes=Buffer.concat([d.update(row.ciphertext),d.final()]);
  if(bytes.length!==row.bytes||sha(bytes)!==row.sha256)throw Error('Evidence integrity mismatch');
  return bytes;
}
