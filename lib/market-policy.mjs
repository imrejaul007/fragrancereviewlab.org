// Index only an approved country guide with actual currently visible local evidence.
export const hasMarketEvidence=(approved,recordCount)=>approved===true&&Number(recordCount)>0;
export function marketCode(segment,allowed){
 if(typeof segment!=='string'||!(/^[a-z]{2}$/).test(segment))return null;
 const code=segment.toUpperCase();
 return allowed.includes(code)?code:null;
}

export const marketPageSize = 8;
export function marketPage(value) {
  if (value === undefined) return 1;
  return typeof value === 'string' && /^[1-9]\d{0,6}$/.test(value)
    ? Number(value) : null;
}
