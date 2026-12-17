'use server';
import {redirect} from 'next/navigation';
import {user,originOK} from '../../../lib/auth';
import {transaction} from '../../../lib/db';
import {openCase,updateCase} from '../../../lib/moderation-cases.mjs';
async function reviewer(){if(!await originOK())throw Error('Invalid origin');const me=await user();if(me?.role!=='reviewer')throw Error('Reviewer required');return me.id;}
export async function startCase(f:FormData){
 const actor=await reviewer();
 let message;
 try{await transaction(c=>openCase(c,actor,Object.fromEntries(f)));message='Private case created.'}catch{message='Case not created. Check independence, submission ID and prior case.'}
 redirect('/admin/cases?message='+encodeURIComponent(message));
}
export async function moveCase(f:FormData){
 const actor=await reviewer();let message;
 try{await transaction(c=>updateCase(c,actor,Object.fromEntries(f)));message='Case event recorded.'}catch{message='Case event refused. Check the current state, rationale and reviewer independence.'}
 redirect('/admin/cases?message='+encodeURIComponent(message));
}
