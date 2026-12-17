import {user,originOK} from '../../../../lib/auth';
import {transaction} from '../../../../lib/db';
import {addFile} from '../../../../lib/evidence-vault.mjs';
import {uploadsReady,keyFromEnv,maxEvidenceBytes} from '../../../../lib/vault-crypto.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'};
function go(message:string){return new Response(null,{status:303,headers:{...headers,Location:'/admin/vault?message='+encodeURIComponent(message)}})}
export async function POST(req:Request){
 if(!await originOK())return new Response('Invalid origin',{status:403,headers});
 const me=await user();if(me?.role!=='editor')return new Response('Forbidden',{status:403,headers});
 if(!uploadsReady())return go('Evidence uploads are disabled.');
 const type=req.headers.get('content-type')??'';
 const max=maxEvidenceBytes+65536;
 if(!type.startsWith('multipart/form-data;')||!req.body)return go('PDF upload required.');
 const declared=Number(req.headers.get('content-length'));
 if(Number.isFinite(declared)&&declared>max)return go('File exceeds upload limit.');
 try{
  const reader=req.body.getReader(),chunks:Uint8Array[]=[];
  let size=0;
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   size+=value.byteLength;
   if(size>max){await reader.cancel();return go('File exceeds upload limit.')}
   chunks.push(value);
  }
  const data=await new Response(Uint8Array.from(Buffer.concat(chunks)),{headers:{'content-type':type}}).formData();
  const file=data.get('file'),observation=data.get('observation'),label=data.get('label');
  if(!(file instanceof File)||file.type!=='application/pdf'||file.size>maxEvidenceBytes||typeof observation!=='string'||typeof label!=='string'||data.get('checked')!=='on')return go('Check the PDF, source observation and handling confirmation.');
  const bytes=Buffer.from(await file.arrayBuffer());
  await transaction(c=>addFile(c,me.id,{observation,label,bytes},keyFromEnv()));
 }catch{return go('File not retained. Check the file, case, limits and configuration.')}
 return go('Private PDF encrypted and retained.');
}
