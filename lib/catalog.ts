export const sections = {
 companies:{kind:'company',title:'Company directory',description:'Research on fragrance houses, manufacturers, distributors, wholesalers and retailers.'},
 products:{kind:'product',title:'Product reviews',description:'Evidence-led reviews of fragrance oils, perfumes, oud, ingredients, packaging and equipment.'},
 'lab-reports':{kind:'test',title:'Laboratory reports',description:'Published test methods, observations, sample identity and limitations.'},
 documents:{kind:'document',title:'Document verification',description:'IFRA, SDS, COA, analytical reports and origin evidence.'},
 research:{kind:'research',title:'Research library',description:'Original research and evidence-based studies.'},
 alerts:{kind:'alert',title:'Consumer alerts',description:'Substantiated safety notices and consumer protection findings.'},
 verification:{kind:'verification',title:'Verification registry',description:'Scoped findings, not blanket certifications or regulatory approval.'},
 countries:{kind:'country',title:'Country directory',description:'Regional fragrance supply-chain research.'},
 corrections:{kind:'correction',title:'Corrections',description:'Dated corrections, clarifications and updates.'}
} as const;
export const categories=['Fragrance oils','Perfumes','Attars','Essential oils','Oud and agarwood','Aroma chemicals','Botanical extracts','Perfumery bases','Home fragrances','Candle supplies','Bakhoor and incense','Cosmetic fragrances','Industrial fragrances','Packaging','Manufacturing equipment','Laboratory equipment','Professional services','Education'];
export function section(key:string){return Object.hasOwn(sections,key)?sections[key as keyof typeof sections]:undefined;}
