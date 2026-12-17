'use server';
import {redirect} from 'next/navigation';
import {user,originOK} from '../../../lib/auth';
import {transaction} from '../../../lib/db';
import {addMeasurement,reviewMeasurement} from '../../../lib/lab-register.mjs';
function done(message:string):never{redirect('/admin/measurements?message='+encodeURIComponent(message))}
export async function saveMeasurement(f:FormData){
  if(!await originOK())throw Error('Invalid origin');
  const me=await user();if(me?.role!=='editor')throw Error('Forbidden');
  try{await transaction(c=>addMeasurement(c,me.id,Object.fromEntries(f)))}
  catch{done('Measurement not saved. Check the draft report ID, sample dates, measurement fields and result qualifiers.')}
  done('Private measurement saved. Separate source review is pending.');
}
export async function decideMeasurement(f:FormData){
  if(!await originOK())throw Error('Invalid origin');
  const me=await user();if(me?.role!=='reviewer')throw Error('Forbidden');
  try{await transaction(c=>reviewMeasurement(c,me.id,Object.fromEntries(f)))}
  catch{done('Decision refused. Check independence, report state and prior decisions. Withdraw a published report first.')}
  done('Private measurement decision saved.');
}
