import { checkOperations } from './check-operations.mjs';
import { checkDistribution } from './check-distribution.mjs';
import { checkInvestigations } from './check-investigations.mjs';
// Only run after the baseline smoke suite in a disposable CI database.
import { randomBytes, createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import pg from 'pg';
import { guideDigest } from '../lib/guide-policy.mjs';
import { updateRecord } from '../lib/editorial.ts';
if (
  process.env.FRL_TEST_DB !== 'isolated' ||
  !['127.0.0.1', 'localhost'].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw Error('Requires isolated local database');
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
let proc, base;
async function start(port, opts) {
  if (proc) {
    proc.kill();
    await new Promise((r) => proc.once('exit', r));
  }
  base = 'http://127.0.0.1:' + port;
  proc = spawn(
    process.execPath,
    [
      'node_modules/next/dist/bin/next',
      'start',
      '-H',
      '127.0.0.1',
      '-p',
      String(port),
    ],
    {
      env: {
        ...process.env,
        PUBLIC_ORIGIN: base,
        PUBLICATION_ENABLED: 'true',
        ...opts,
      },
      stdio: 'inherit',
    },
  );
  for (let i = 0; i < 90; i++) {
    if (proc.exitCode != null) throw Error('Server exited');
    try {
      if ((await fetch(base + '/')).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw Error('Startup timeout');
}
async function get(path, code = 200) {
  const r = await fetch(base + path);
  assert.equal(r.status, code, path);
  if (code === 503) assert.ok(r.headers.get('retry-after'), path);
  return await r.text();
}
async function tool(name, args = {}) {
  const r = await fetch(base + '/api/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name, arguments: args },
    }),
  });
  return (await r.json()).result;
}
try {
  assert.equal(
    (await db.query('SELECT count(*) AS n FROM accounts')).rows[0].n,
    '0',
  );
  assert.equal(
    (await db.query('SELECT count(*) AS n FROM records')).rows[0].n,
    '0',
  );
  await checkOperations(db);
  await start(3091, {});
  assert.match(await get('/companies'), /noindex/);
  assert.doesNotMatch(await get('/sitemap.xml'), /companies</);
  const coverage=await get('/coverage');
  assert.equal(new Set([...coverage.matchAll(/href="(\/markets\/[a-z]{2})"/g)].map(m=>m[1])).size,195);
  assert.ok((coverage.match(/<a /g)??[]).length<250,'Bounded coverage navigation');
  assert.match(await get('/markets/in'),/noindex/);
  assert.doesNotMatch(await get('/account'), /value="register"/);
  assert.match(await get('/guides?q=oudh'), /oud-agarwood-evaluation/);
  const {
    rows: [editor, reviewer],
  } = await db.query(
    "INSERT INTO accounts(email,display_name,password_hash,role) VALUES ('ed@example.invalid','Editor','unused','editor'),('rev@example.invalid','Reviewer','unused','reviewer') RETURNING id",
  );
  const guide = JSON.parse(
    await readFile('content/guides-foundation.json', 'utf8'),
  ).find((g) => g.slug === 'ifra-certificate');
  await db.query(
    "INSERT INTO guide_reviews(slug,digest,editor_id,reviewer_id,status,source_notes,reviewer_credit,reviewed_at) VALUES($1,$2,$3,$4,'approved','Fixture only','Test credit',now())",
    [guide.slug, guideDigest(guide), editor.id, reviewer.id],
  );
  await db.query(
    `INSERT INTO records(kind,slug,title,summary,body,country,author_id,reviewer_id,status,published_at) SELECT 'company','test-'||i,'Sample '||i,'Vanilla in summary','Fixture data','IN',$1,$2,'published',now() FROM generate_series(1,10051) i`,
    [editor.id, reviewer.id],
  );
  // A populated market still stays out of search until its exact country guide is approved.
  assert.match(await get('/markets/in'),/<meta [^>]*name="robots"[^>]*noindex/);
  assert.doesNotMatch(await get('/sitemaps/base.xml'),/\/markets\/in</);
  const countryMap=JSON.parse(await readFile('content/country-guide-map.json','utf8'));
  const countryDrafts=(await Promise.all(['buyers','foundation','specialist'].map(async group=>JSON.parse(await readFile('content/guides-'+group+'.json','utf8'))))).flat();
  const india=countryDrafts.find(g=>g.slug===countryMap.IN);
  assert.ok(india,'India country guide fixture');
  await db.query("INSERT INTO guide_reviews(slug,digest,editor_id,reviewer_id,status,source_notes,reviewer_credit,reviewed_at) VALUES($1,$2,$3,$4,'approved','Fixture only','Test credit',now())",[india.slug,guideDigest(india),editor.id,reviewer.id]);
  assert.doesNotMatch(await get('/markets/in'),/<meta [^>]*name="robots"[^>]*noindex/);
  const firstMarket = await get('/markets/in');
  const secondMarket = await get('/markets/in?page=2');
  assert.match(firstMarket,/href="\/markets\/in\?page=2"/);
  assert.match(secondMarket,/href="\/markets\/in"[^>]*>Previous/);
  assert.match(secondMarket,/name="robots"[^>]*noindex/);
  const marketTitles = html => [...html.matchAll(/>Sample (\d+)<\/a>/g)].map(m=>m[1]);
  assert.equal(new Set([...marketTitles(firstMarket),...marketTitles(secondMarket)]).size,16);
  assert.equal(marketTitles(await get('/markets/in?page=1257')).length,3);
  await get('/markets/in?page=1258',404);
  await get('/markets/in?page=2&page=3',404);
  assert.match(await get('/markets/in?filter=1'),/<meta [^>]*name="robots"[^>]*noindex/);
  assert.match(await get('/sitemaps/base.xml'),/\/markets\/in</);
  await db.query("UPDATE guide_reviews SET status='revoked' WHERE slug=$1",[india.slug]);
  assert.match(await get('/markets/in'),/<meta [^>]*name="robots"[^>]*noindex/);
  assert.doesNotMatch(await get('/sitemaps/base.xml'),/\/markets\/in</);
  assert.doesNotMatch(await get('/faq?drafts=1'), /FAQPage/);
  const faq = await get('/faq');
  assert.match(faq, /FAQPage/);
  assert.ok(faq.includes(guide.question));
  assert.match(await get('/guides?country=DZ'), /No dedicated guide/);
  assert.doesNotMatch(await get('/guides?country=DZ'), /href="\/guides\/ifra-certificate"/);
  const fullText = JSON.parse(await get('/api/v1/guides?q=universal%20suitability')).guides;
  assert.equal(fullText.length, 1);
  const reviewed = await get('/reviewed-guides?q=universal%20suitability');
  assert.match(reviewed, /href="\/guides\/ifra-certificate"/);
  assert.match(reviewed, /noindex/);
  assert.match(await get('/reviewed-guides?country=dz'), /No approved guides match/);
  await get('/reviewed-guides?page=2', 404);
  assert.deepEqual((await tool('search_approved_guides', { q: 'universal suitability' })).structuredContent.data, fullText);
  assert.deepEqual(JSON.parse(await get('/api/v1/guides?country=dz')).guides, []);
  await get('/api/v1/guides?country=zz&country=dz', 400);
  await checkInvestigations(db, editor.id, reviewer.id);
  const read = async (path) => JSON.parse(await get('/api/v1/records' + path));
  const penultimate = await read('?offset=10000');
  assert.equal(penultimate.nextOffset, 10050);
  const last = await read('?offset=10050');
  assert.equal(last.records.length, 1);
  assert.equal(last.nextOffset, null);
  assert.equal(last.records[0].slug, 'test-10051');
  assert.deepEqual(
    (await read('?after=' + penultimate.nextAfter)).records,
    last.records,
  );
  assert.equal((await read('?q=vanilla')).records.length, 50);
  assert.match(await get('/companies?page=202'), /test-10051/);
  const results = await tool('search_records', { q: 'vanilla', country: 'in' });
  assert.equal(results.structuredContent.data.length, 50);
  assert.ok(results.structuredContent.nextAfter);
  assert.match(results.structuredContent.data[0].url, /companies\/test-1$/);
  await get('/sitemaps/base-1.xml',404);
  await get('/sitemaps/00.xml',404);
  const index = await get('/sitemap.xml');
  const paths = Array.from(
    index.matchAll(/<loc>(.*?)<\/loc>/g),
    (m) => new URL(m[1]).pathname,
  );
  assert.ok(paths.includes('/sitemaps/base.xml'));
  const chunks = (await Promise.all(paths.map((path) => get(path)))).join('');
  assert.equal(new Set(chunks.match(/companies\/test-\d+/g)).size, 10051);
  assert.match(chunks, /guides\/ifra-certificate/);
  assert.match(await get('/guides/ifra-certificate'), /application\/ld\+json/);
  assert.equal(JSON.parse(await get('/api/v1/guides')).guides.length, 1);
  await db.query("UPDATE guide_reviews SET status='revoked' WHERE slug=$1", [
    guide.slug,
  ]);
  assert.match(await get('/guides/ifra-certificate'), /noindex/);
  assert.equal(JSON.parse(await get('/api/v1/guides')).guides.length, 0);
  assert.equal(
    (await tool('search_approved_guides')).structuredContent.data.length,
    0,
  );
  assert.doesNotMatch(await get('/sitemaps/base.xml'), /ifra-certificate/);
  const locales = JSON.parse(await readFile('content/locales.json', 'utf8'));
  const lists = JSON.parse(
    await readFile('content/localized-buyer-checklists.json', 'utf8'),
  );
  const buyers = JSON.parse(
    await readFile('content/guides-buyers.json', 'utf8'),
  );
  const source = buyers.find((g) => g.slug === 'verify-fragrance-supplier');
  const approve = async (item) =>
    db.query(
      "INSERT INTO guide_reviews(slug,digest,editor_id,reviewer_id,status,source_notes,reviewer_credit,reviewed_at) VALUES($1,$2,$3,$4,'approved','Fixture only','Test credit',now())",
      [item.slug, guideDigest(item), editor.id, reviewer.id],
    );
  for (const code of ['fr', 'ar']) {
    const locale = locales.find((l) => l.locale === code);
    await approve({
      ...locale,
      slug: 'translation-' + code,
      checklist: lists.find((l) => l.locale === code),
      sourceDigest: guideDigest(source),
    });
  }
  assert.match(await get('/languages/fr'), /noindex/);
  const checklists = async () => JSON.parse(await get('/api/v1/checklists?locale=fr')).checklists;
  assert.deepEqual(await checklists(), []);
  await approve(source);
  const french = await checklists();
  assert.equal(french.length, 1);
  assert.deepEqual((await tool('search_approved_checklists',{ locale: 'fr' })).structuredContent.data, french);
  assert.equal(french[0].checks.length, lists.find(l => l.locale==='fr').checks.length);
  assert.doesNotMatch(JSON.stringify(french),/sourceDigest|review_notes|editor_id|translation draft/);
  assert.match(await get('/languages/fr'), /hreflang="ar"/i);
  assert.match(await get('/languages/ar'), /hreflang="fr"/i);
  assert.match(await get('/sitemaps/base.xml'), /languages\/fr/);
  await db.query("UPDATE guide_reviews SET status='revoked' WHERE slug=$1", [
    source.slug,
  ]);
  assert.match(await get('/languages/fr'), /noindex/);
  assert.doesNotMatch(await get('/sitemaps/base.xml'), /languages\/fr/);
  assert.deepEqual(await checklists(), []);
  assert.deepEqual((await tool('search_approved_checklists')).structuredContent.data, []);
  console.log('Passed guide search, FAQ and translated checklist approval checks');
  const r = last.records[0];
  const feed = async (suffix = '') =>
    JSON.parse(await get('/api/v1/changes' + suffix));
  assert.deepEqual((await feed()).items, []);
  await get('/api/v1/changes?before=0', 400);
  await get('/api/v1/changes?before=2&before=3', 400);
  assert.match(await get('/corrections'), /noindex/);
  const revision = {
    title: 'Amended headline',
    summary: 'Amended description',
    version: (
      await db.query(
        'SELECT updated_at::text AS version FROM records WHERE id=$1',
        [r.id],
      )
    ).rows[0].version,
  };

  await db.query("UPDATE records SET title='Café Oudh' WHERE slug='test-2'");
  for (const q of ['cafe زيت العود', 'Café عود']) {
    assert.match(await get('/compare?q=' + encodeURIComponent(q)), /Café Oudh/);
    assert.equal(
      (await read('?q=' + encodeURIComponent(q))).records[0].slug,
      'test-2',
    );
  }
  await db.query('BEGIN');
  await updateRecord(
    db,
    r.id,
    reviewer.id,
    'correct',
    'Review the corrected finding in this fixture.',
    'This synthetic record now has a documented updated body and a correction note.',
    revision,
  );
  await db.query('COMMIT');
  assert.match(await get('/companies/test-10051'), /corrected finding/);
  await assert.rejects(
    updateRecord(
      db,
      r.id,
      reviewer.id,
      'withdraw',
      'A stale request must never overwrite a correction.',
      '',
      revision,
    ),
    /Record changed/,
  );
  const corrected = (await read('?q=amended')).records[0];
  assert.equal(corrected.title, revision.title);
  assert.equal(corrected.summary, revision.summary);
  assert.match(await get('/corrections'), /corrected finding/);
  assert.doesNotMatch(await get('/corrections'), /noindex/);
  assert.match(await get('/sitemaps/base.xml'), /corrections</);
  const change = (await feed()).items[0];
  const changesPage = (await tool('get_changes')).structuredContent.data;
  assert.deepEqual(changesPage.items, [change]);
  assert.deepEqual((await tool('get_changes', {before: change.id})).structuredContent.data.items, []);
  assert.equal(change.url, corrected.url);
  assert.deepEqual(Object.keys(change).sort(), [
    'changed_at',
    'id',
    'kind',
    'operation',
    'public_note',
    'record_id',
    'title',
    'url',
  ]);
  assert.equal((await feed('?before=' + change.id)).items.length, 0);

  await db.query('BEGIN');
  await updateRecord(
    db,
    r.id,
    reviewer.id,
    'withdraw',
    'The supporting evidence was withdrawn in this test.',
    '',
  );
  await db.query('COMMIT');
  await get('/companies/test-10051', 404);
  const notices = await feed();
  assert.deepEqual((await tool('get_changes')).structuredContent.data.items, notices.items);
  assert.equal(notices.items.length, 1);
  assert.equal(notices.items[0].operation, 'withdraw');
  assert.equal(notices.items[0].url, null);
  assert.equal(notices.items[0].record_id, r.id);
  assert.equal(notices.items[0].title, null);
  const history = await get('/corrections');
  assert.match(history, /supporting evidence was withdrawn/);
  assert.doesNotMatch(
    history + JSON.stringify(notices),
    /test-10051|Amended headline|corrected finding|Fixture data|previous_body|actor_id/,
  );
  await db.query(
    `INSERT INTO record_changes(record_id,actor_id,operation,public_note,previous_body) SELECT id,$1,'correct','Synthetic entry '||id,'Private old copy' FROM records WHERE status='published' ORDER BY id LIMIT 25`,
    [reviewer.id],
  );
  const first = await feed();
  assert.equal(first.items.length, 25);
  assert.deepEqual(
    (await feed('?before=' + first.nextBefore)).items,
    notices.items,
  );
  assert.match(await get('/corrections?before=' + first.nextBefore), /noindex/);

  assert.equal((await read('?offset=10000')).nextOffset, null);
  // Real HTTP reads with temporary staff sessions in the disposable test database.
  async function staff(account) {
    const token = randomBytes(32).toString('hex');
    await db.query(
      "INSERT INTO sessions(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval '5 minutes')",
      [createHash('sha256').update(token).digest('hex'), account.id],
    );
    return async (path) => {
      const response = await fetch(base + path, {
        headers: { Cookie: 'frl_session=' + token },
        redirect: 'manual',
      });
      assert.equal(response.status, 200, path);
      return (await response.text()).replace(/<!--[^]*?-->/g, '');
    };
  }
  const reviewPage = await staff(reviewer),
    editPage = await staff(editor);
  await db.query(
    `INSERT INTO records(kind,slug,title,summary,body,author_id) SELECT 'product','draft-'||i,'Item number '||i,'Synthetic','Draft fixture',$1 FROM generate_series(1,101) i`,
    [editor.id],
  );
  assert.match(await reviewPage('/admin?drafts=5'), /draft-1\b/);
  assert.match(await reviewPage('/admin/decisions?directory=402'), /Sample 1</);
  assert.match(
    await reviewPage(
      '/admin/decisions?q=test-10050&id=' + penultimate.nextAfter,
    ),
    /Corrected summary/,
  );
  assert.match(
    await editPage('/admin/research?companies=5&products=5'),
    /Previous companies/,
  );
  await db.query(
    `INSERT INTO guide_reviews(slug,digest,editor_id,source_notes) SELECT 'old-'||i,repeat('0',64),$1,'Historical' FROM generate_series(1,501) i`,
    [editor.id],
  );
  assert.match(await reviewPage('/admin/content'), /Fixture only/);
  assert.match(await reviewPage('/admin/readiness'), /Assessment visibility/);
  assert.match(await editPage('/admin/readiness'), /Editor and reviewer accounts present/);
  console.log('Passed staff queue, record finder and exact revision tests');
  await checkDistribution(db, editor.id, reviewer.id, get, tool);
  await get('/api/health');
  const changed = await db.query(
    'SELECT name,checksum FROM frl_migrations ORDER BY name DESC LIMIT 1',
  );
  const { name, checksum } = changed.rows[0];
  await db.query("UPDATE frl_migrations SET checksum='fixture' WHERE name=$1", [
    name,
  ]);
  try {
    assert.deepEqual(JSON.parse(await get('/api/health', 503)), {
      status: 'unavailable',
    });
  } finally {
    await db.query('UPDATE frl_migrations SET checksum=$1 WHERE name=$2', [
      checksum,
      name,
    ]);
  }
  await get('/api/health');
  await start(3092, {
    DATABASE_URL: 'postgresql://invalid@127.0.0.1:1/absent',
  });
  for (const path of [
    '/api/health',
    '/companies',
    '/companies/test-1',
    '/sitemap.xml',
    '/reviewed-guides',
    '/api/v1/guides',
    '/api/v1/checklists',
    '/api/v1/records',
    '/api/v1/records/company/test-1',
    '/corrections',
    '/api/v1/changes',
  ])
    await get(path, 503);
  assert.equal((await tool('search_approved_guides')).isError, true);
  assert.equal((await tool('get_changes')).isError, true);
  await get('/methodology');
  await start(3093, { PUBLIC_DISPLAY_ENABLED: 'false' });
  for (const path of [
    '/companies',
    '/sitemap.xml',
    '/api/v1/records',
    '/api/v1/records/company/test-1',
    '/corrections',
    '/api/v1/changes',
    '/api/v1/guides',
    '/api/v1/checklists',
    '/api/v1/reviews?company=test-1',
  ])
    await get(path, 503);
  assert.equal((await tool('search_records')).isError, true);
  console.log(
    'Passed pagination, sitemap, search, approval, corrections, outage and display pause',
  );
} finally {
  proc?.kill();
  await db.end();
}
