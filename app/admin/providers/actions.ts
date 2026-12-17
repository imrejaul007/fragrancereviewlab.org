'use server';
import {redirect} from 'next/navigation';
import {user,originOK} from '../../../lib/auth';
import {transaction} from '../../../lib/db';
import {proposePermission,decidePermission} from '../../../lib/provider-permissions.mjs';
async function run(data:FormData,operation:'propose'|'decide'){
 const me=await user();
 if(!me||me.role!==(operation==='propose'?'editor':'reviewer')||!await originOK())redirect('/account');
 let message='Permission recorded';
 try{await transaction(c=>operation==='propose'?proposePermission(c,me.id,Object.fromEntries(data.entries())):decidePermission(c,me.id,Object.fromEntries(data.entries())))}catch(e){message=e instanceof Error&&!(e as {code?:string}).code?e.message:'Permission request refused'}
 redirect('/admin/providers?message='+encodeURIComponent(message));
}
export async function propose(data:FormData){await run(data,'propose')}
export async function decide(data:FormData){await run(data,'decide')}
