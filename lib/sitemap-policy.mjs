export const capacity = 50000;
export function baseShardNames(count) {
  const length = Math.max(1,Math.ceil(count / capacity));
  if(length > capacity) throw Error('Sitemap index capacity exceeded');
  return Array.from({length},(_,i)=>i ? 'base-'+i : 'base');
}
export function baseOffset(file) {
  if (file === 'base.xml') return 0;
  const match = /^base-([1-9][0-9]{0,4})\.xml$/.exec(file);
  return match && Number(match[1]) < capacity ? Number(match[1])*capacity : null;
}
