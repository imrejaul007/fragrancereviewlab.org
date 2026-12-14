export const weights=Object.freeze({testing:20,documentation:15,identity:10,reputation:10,origin:10,traceability:10,service:5,listing:5,pricing:5,delivery:5,ethics:3,social:2});
export function score(criteria,{conflict=false,safetyConcern=false}={}){
 let coverage=0,total=0;for(const [key,w] of Object.entries(weights)){const item=criteria[key];if(!item||item.verified!==true||typeof item.evidenceId!=='string'||!item.evidenceId.trim()||!Number.isFinite(item.score)||item.score<0||item.score>100)continue;coverage+=w;total+=w*item.score;}
 if(conflict||safetyConcern||coverage<80||!criteria.testing?.verified||!criteria.documentation?.verified||!criteria.identity?.verified||!['testing','documentation','identity'].every(k=>typeof criteria[k].evidenceId==='string'&&criteria[k].evidenceId.trim()&&Number.isFinite(criteria[k].score)&&criteria[k].score>=0&&criteria[k].score<=100))return {score:null,coverage,status:conflict?'conflict_review_required':safetyConcern?'safety_review_required':'insufficient_evidence'};
 return {score:Math.round(total/coverage),coverage,status:'rated'};
}
