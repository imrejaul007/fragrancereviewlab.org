'use server';
import {redirect} from 'next/navigation';
import {user,originOK} from '../../../lib/auth';
import {transaction} from '../../../lib/db';
import {recordAssertion,decideAssertion} from '../../../lib/catalogue-register.mjs';
export async function createAssertion(form:FormData){
 if(!await originOK())throw Error('Invalid origin');
 const me=await user();if(me?.role!=='editor')throw Error('Editor required');
 let message;
 try{await transaction(c=>recordAssertion(c,me.id,Object.fromEntries(form)));message='Private catalogue assertion recorded.'}catch{message='Assertion refused. Check subject IDs, source scope, variant, sample and duplicate reference.'}
 redirect('/admin/catalogue?message='+encodeURIComponent(message));
}
export async function reviewAssertion(form:FormData){
 if(!await originOK())throw Error('Invalid origin');
 const me=await user();if(me?.role!=='reviewer')throw Error('Reviewer required');
 let message;
 try{await transaction(c=>decideAssertion(c,me.id,Object.fromEntries(form)));message='Private decision recorded. Public records and ratings unchanged.'}catch{message='Decision refused. Check source confirmation, dependencies, independence, recusal and prior decisions.'}
 redirect('/admin/catalogue?message='+encodeURIComponent(message));
}
