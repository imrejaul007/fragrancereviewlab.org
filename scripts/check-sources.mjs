// Run only on repository-owned reference lists. This never grants editorial approval.
import { readFile } from 'node:fs/promises';
const read = async key => JSON.parse(await readFile(
  new URL('../content/' + key + '.json', import.meta.url), 'utf8',
));
const urls = new Map();
function add(url, subject) {
  const u = new URL(url);
  if (u.protocol !== 'https:' || u.username || u.password)
    throw Error('Expected public HTTPS reference');
  if (!urls.has(url)) urls.set(url, new Set());
  urls.get(url).add(subject);
}
for (const group of ['buyers','foundation','specialist'])
  for (const guide of await read('guides-' + group))
    for (const {url} of guide.sources) add(url,guide.slug);
for (const source of await read('authority-sources')) add(source.url,'authority/' + source.region);
for (const source of await read('association-sources')) add(source.source,'association/' + source.country);
const jobs = [...urls];
if (process.argv.includes('--inventory')) {
  console.log(JSON.stringify({ references: jobs.length, usages: jobs.reduce((n,[,s]) => n+s.size,0) }));
  process.exit(0);
}
const results = [];
async function check() {
  while (jobs.length) {
    const [url, subjects] = jobs.shift();
    let status = 'unavailable', redirect = null;
    try {
      const r = await fetch(url, { redirect:'manual', signal:AbortSignal.timeout(12000) });
      status = r.status;
      if (r.headers.has('location')) redirect = new URL(r.headers.get('location'),url).href;
      await r.body?.cancel();
    } catch {}
    const inspect = !(status >= 200 && status < 300);
    results.push({ time: new Date().toISOString(), url, subjects:[...subjects], status, redirect, inspect });
  }
}
await Promise.all(Array.from({length:3},check));
for (const row of results.sort((a,b)=>a.url.localeCompare(b.url))) console.log(JSON.stringify(row));
const flagged = results.filter(r=>r.inspect).length;
console.error('Checked',urls.size,'references. Inspect',flagged,'access results. Review claim scope separately.');
if (flagged && process.argv.includes('--strict')) process.exitCode = 1;
