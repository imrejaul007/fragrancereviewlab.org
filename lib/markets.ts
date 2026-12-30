import regions from '../content/country-coverage.json';
import {countryGuides,guideCountryNames,countryForGuide} from './guides';
import {approvedGuides} from './guide-publication';
import {query} from './db';
import {visible} from './site.mjs';
import {recordUrl} from './records';
import {hasMarketEvidence,marketCode,marketPageSize} from './market-policy.mjs';
const codes=Object.values(regions).flat();
export function market(segment:string){
 const code=marketCode(segment,codes);
 if(!code)return null;
 const region=Object.entries(regions).find(([,list])=>list.includes(code))?.[0]??'';
 return {code,region,place:guideCountryNames.of(code)??code,guide:countryGuides[code]??null,path:'/markets/'+segment};
}
const eligibleKinds="kind IN ('company','product','test','document','research','verification')";
export async function marketRecords(code:string,page=1){
 if(!visible())throw Error('Display paused');
 const rows=await query("SELECT kind,slug,title,summary,updated_at,count(*) OVER() AS inventory FROM visible_records WHERE status='published' AND country=$1 AND "+eligibleKinds+" ORDER BY updated_at DESC,id DESC LIMIT $2 OFFSET $3",[code,marketPageSize,(page-1)*marketPageSize]);
 return {count:Number(rows[0]?.inventory??0),items:rows.map(r=>({...r,url:recordUrl(r.kind,r.slug)}))};
}
export async function marketIndexPaths(approved:Awaited<ReturnType<typeof approvedGuides>>){
 const eligible=approved.map(g=>countryForGuide(g.slug)).filter((x):x is string=>!!x&&codes.includes(x));
 if(!eligible.length)return [];
 const rows=await query("SELECT country,count(*) AS inventory FROM visible_records WHERE status='published' AND country=ANY($1::text[]) AND "+eligibleKinds+" GROUP BY country ORDER BY country",[eligible]);
 return rows.filter(r=>hasMarketEvidence(true,r.inventory)).map(r=>'/markets/'+String(r.country).toLowerCase());
}
