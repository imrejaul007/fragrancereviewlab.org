import {numericId} from './evidence-policy.mjs';
export const resultKinds=['numeric','less-than','greater-than','not-detected','qualitative'];
function read(input,key,min,max){
  const raw=input[key]??'';
  if(typeof raw!=='string'||raw.trim().length<min||raw.trim().length>max||raw.includes('\0'))
    throw Error('Invalid '+key);
  return raw.trim();
}
// Keep decimal text; never round measured values or infer units.
function decimal(v,nonnegative=false){
  if(!v)return null;
  if(!/^-?\d{1,14}(\.\d{1,10})?$/.test(v)||nonnegative&&Number(v)<0)
    throw Error('Invalid measurement decimal');
  return v;
}
export function parseMeasurement(input,today=new Date().toISOString().slice(0,10)){
  const report=numericId(read(input,'report',1,18));
  const metric=read(input,'metric',2,160),method=read(input,'method',5,300);
  const date=read(input,'date',10,10),d=new Date(date+'T00:00:00Z');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(d.valueOf())||d.toISOString().slice(0,10)!==date||date>today)
    throw Error('Invalid measurement date');
  const kind=read(input,'kind',1,20);
  if(!resultKinds.includes(kind))throw Error('Unknown result type');
  const value=decimal(read(input,'value',0,26)),unit=read(input,'unit',0,40)||null,
    qualitative=read(input,'qualitative',0,500)||null,
    uncertainty=decimal(read(input,'uncertainty',0,26),true),limit=decimal(read(input,'limit',0,26),true);
  if(kind==='qualitative'){
    if(value!==null||unit||uncertainty!==null||limit!==null||!qualitative||qualitative.length<2)throw Error('Qualitative results cannot contain numeric values');
  }else{
    if(!unit||qualitative||kind==='not-detected'&&(value!==null||limit===null)||kind!=='not-detected'&&value===null)throw Error('Result qualifier, units or detection limit missing');
    if(uncertainty!==null&&kind!=='numeric')throw Error('Uncertainty is only recorded for numeric results');
  }
  const count=read(input,'replicates',1,4);
  if(!/^[1-9]\d{0,3}$/.test(count)||Number(count)>1000)throw Error('Invalid replicate count');
  const proof=read(input,'proof',6,64);
  if(!/^[A-Za-z0-9_-]+$/.test(proof))throw Error('Opaque evidence reference required');
  return {report,metric,method,date,kind,value,unit,qualitative,uncertainty,limit,replicates:Number(count),
    instrument:read(input,'instrument',2,200),calibration:read(input,'calibration',10,500),conditions:read(input,'conditions',20,2000),
    controls:read(input,'controls',10,1000),limitations:read(input,'limitations',20,1000),proof};
}
export function parseLabDecision(input){
  const measurement=numericId(read(input,'measurement',1,18)),outcome=read(input,'outcome',1,30),rationale=read(input,'rationale',30,2000);
  if(!['source-confirmed','insufficient','withdrawn'].includes(outcome)||input.independent!=='on')throw Error('Independent review required');
  return {measurement,outcome,rationale};
}
