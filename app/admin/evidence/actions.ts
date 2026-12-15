'use server';
import { redirect } from 'next/navigation';
import { user, originOK } from '../../../lib/auth';
import { transaction } from '../../../lib/db';
import { recordObservation, decideObservation } from '../../../lib/evidence-register.mjs';

function done(message:string):never {
  redirect('/admin/evidence?message='+encodeURIComponent(message));
}
export async function addObservation(f:FormData){
  if(!await originOK()) throw Error('Invalid origin');
  const me=await user();
  if(me?.role!=='editor') throw Error('Forbidden');
  try {
    await transaction(c=>recordObservation(c,me.id,Object.fromEntries(f)));
  }catch{
    done('Observation not saved. Check the source fields, subject IDs and sample relationship.');
  }
  done('Private observation saved for separate review.');
}
export async function reviewObservation(f:FormData){
  if(!await originOK()) throw Error('Invalid origin');
  const me=await user();
  if(me?.role!=='reviewer') throw Error('Forbidden');
  try {
    await transaction(c=>decideObservation(c,me.id,Object.fromEntries(f)));
  }catch{
    done('Decision not saved. Check the review fields, recusal and current observation status.');
  }
  done('Private decision recorded. No public rating or finding has changed.');
}
