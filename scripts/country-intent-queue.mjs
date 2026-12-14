import {readFileSync} from 'node:fs';
const read=name=>JSON.parse(readFileSync(new URL('../content/'+name+'.json',import.meta.url),'utf8'));
const regions=read('country-coverage'),intents=read('research-intents'),map=read('country-guide-map');
const names=new Intl.DisplayNames(['en'],{type:'region'});
const rows=Object.entries(regions).flatMap(([region,codes])=>codes.flatMap(country=>intents.map(i=>({id:country+':'+i.id,country,region,intent:i.id,proposedQuery:i.question.replace('{country}',names.of(country)??country),queryLanguage:'en',generalGuide:i.guide,countryGuide:map[country]??null,observedQuery:null,observationSource:null,observationDate:null,searchVolume:null,impressions:null,localSourceUrl:null,localSourceCheckedAt:null,translator:null,technicalReviewer:null,independentApprover:null,status:'hypothesis'}))));
process.stdout.write(JSON.stringify(rows,null,2)+'\n');
