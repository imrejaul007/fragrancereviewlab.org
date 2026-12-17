// Index only an approved country guide with actual currently visible local evidence.
export const hasMarketEvidence=(approved,recordCount)=>approved===true&&Number(recordCount)>0;
export function marketCode(segment,allowed){
 if(typeof segment!=='string'||!(/^[a-z]{2}$/).test(segment))return null;
 const code=segment.toUpperCase();
 return allowed.includes(code)?code:null;
}
