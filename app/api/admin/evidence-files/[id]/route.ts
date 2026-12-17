import {user} from '../../../../../lib/auth';
import {transaction} from '../../../../../lib/db';
import {readFile} from '../../../../../lib/evidence-vault.mjs';
import {vaultReady,keyFromEnv} from '../../../../../lib/vault-crypto.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"};
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){
 const me=await user();if(!me||me.role==='consumer'||!vaultReady())return new Response('Not found',{status:404,headers});
 const {id}=await params;
 if(!/^[1-9]\d{0,17}$/.test(id))return new Response('Not found',{status:404,headers});
 try{
  const result=await transaction(c=>readFile(c,me.id,id,keyFromEnv()));
  if(!result)return new Response('Not found',{status:404,headers});
  return new Response(Uint8Array.from(result),{headers:{...headers,'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="FRL-evidence-'+id+'.pdf"'}});
 }catch{return new Response('Evidence unavailable',{status:503,headers})}
}
