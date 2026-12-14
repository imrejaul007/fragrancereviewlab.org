import foundation from '../content/guides-foundation.json';
import buyers from '../content/guides-buyers.json';
import specialist from '../content/guides-specialist.json';
export const guides=[...foundation,...buyers,...specialist];
export const guideCategories=[...new Set(guides.map(g=>g.category))];
export function findGuide(slug:string){return guides.find(g=>g.slug===slug);}
export function searchGuides(q:string,category=''){const needle=q.trim().toLowerCase();return guides.filter(g=>(!category||g.category===category)&&(!needle||[g.title,g.summary,g.method,g.limits,g.category].join(' ').toLowerCase().includes(needle)));}
