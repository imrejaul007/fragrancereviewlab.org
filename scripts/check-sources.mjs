// Monthly editorial review aid. No automatic approvals or external link changes.
import { readFile } from 'node:fs/promises';
const urls = new Map();
for (const group of ['buyers', 'foundation', 'specialist']) {
  const data = JSON.parse(
    await readFile(
      new URL('../content/guides-' + group + '.json', import.meta.url),
      'utf8',
    ),
  );
  for (const guide of data)
    for (const { url } of guide.sources) {
      const u = new URL(url);
      if (u.protocol !== 'https:')
        throw Error('Only public HTTPS references are supported');
      if (!urls.has(url)) urls.set(url, []);
      urls.get(url).push(guide.slug);
    }
}
for (const [url, slugs] of urls) {
  let status, final;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    status = r.status;
    final = r.url;
    await r.body?.cancel();
  } catch {
    status = 'unavailable';
  }
  console.log(
    JSON.stringify({
      time: new Date().toISOString(),
      url,
      slugs,
      status,
      final,
      review: 'Check scope and evidence manually',
    }),
  );
}
