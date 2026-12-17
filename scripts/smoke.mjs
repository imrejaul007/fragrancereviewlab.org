import assert from 'node:assert/strict';
const base = 'http://127.0.0.1:3000';
let ready = false;
for (let i = 0; i < 30; i++) {
  try {
    const r = await fetch(base + '/api/health');
    if (r.ok) {
      ready = true;
      break;
    }
  } catch {}
  await new Promise((r) => setTimeout(r, 1000));
}
assert.ok(ready, 'Server failed health readiness');
const checks = [
  ['/about', 'How can I flag an error'],
  ['/', 'How to check a fragrance supplier'],
  ['/companies', 'No published records'],
  ['/api/v1/records', '"records":[]'],
  ['/sitemap.xml', 'methodology'],
  ['/guides', 'educational guides'],
  ['/guides/ifra-certificate', 'Technical/editorial approval pending'],
  ['/coverage', '195'],
  ['/markets/in', 'Fragrance supplier research in India'],
  ['/markets/ss', 'Fragrance supplier research in South Sudan'],
  ['/guides/verified-purchase', 'Technical/editorial approval pending'],
  ['/guides/attar-roll-on-testing', 'Technical/editorial approval pending'],
  ['/research-protocols', 'Company credibility investigation'],
  ['/glossary', 'Chain of custody'],
  ['/faq?q=verified%20purchase', 'verified purchase'],
  ['/sources', 'Official regulatory research sources'],
  ['/api/v1/sources', 'reference_sources'],
  ['/languages/fr', 'Recherche et évaluation des parfums'],
];
for (const [path, needle] of checks) {
  const r = await fetch(base + path);
  const body = await r.text();
  console.log(path, r.status, body.length);
  assert.ok(r.ok, path + ' HTTP ' + r.status);
  const normalized = body.replace(/<!--[^]*?-->/g, '').toLowerCase();
  assert.ok(
    normalized.includes(needle.toLowerCase()),
    path + ' missing ' + needle + '; response excerpt: ' + body.slice(0, 600),
  );
}
for (const path of ['/markets/in', '/markets/ss', '/markets/in?sort=latest']) {
  const res = await fetch(base+path);
  assert.ok(res.ok,path);
  assert.match(await res.text(), /<meta [^>]*name="robots"[^>]*noindex/,path+' must not be indexed yet');
}
assert.equal((await fetch(base+'/markets/zz')).status,404);
const approved = await (await fetch(base + '/api/v1/guides')).json();
assert.deepEqual(
  approved.guides,
  [],
  'Draft guidance must not enter public API',
);
const site = await (await fetch(base + '/sitemap.xml')).text();
assert.ok(
  !site.includes('/guides/ifra-certificate')&&!site.includes('/markets/'),
  'Draft guides and evidence-empty markets must not enter sitemap',
);
const mcp = await fetch(base + '/api/mcp', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name: 'search_approved_guides', arguments: { q: 'ifra' } },
  }),
});
assert.deepEqual(JSON.parse((await mcp.json()).result.content[0].text), []);
const assoc = await fetch(base + '/industry-associations');
assert.equal(assoc.status, 200);
assert.ok((await assoc.text()).includes('IFRA membership source'));
const privateLeads = await fetch(base + '/admin/leads', { redirect: 'manual' });
assert.ok(
  [303, 307, 308].includes(privateLeads.status),
  'Research leads require staff authentication',
);
const providerAdmin = await fetch(base+'/admin/providers',{redirect:'manual'});
assert.ok([303,307,308].includes(providerAdmin.status),'Provider permissions require staff authentication');
assert.ok(!site.includes('/admin/providers'),'Private permissions excluded from sitemap');
console.log('Smoke checks passed');
const builder = await fetch(base + '/business');
assert.ok(
  builder.ok && (await builder.text()).includes('Show reviews on your website'),
);
assert.equal(builder.headers.get('x-frame-options'), 'DENY');
const spec = await (await fetch(base + '/api/v1/reviews/openapi.json')).json();
assert.ok(spec.paths['/api/v1/reviews'].get);
const missing = await fetch(base + '/api/v1/reviews?company=missing');
assert.equal(missing.status, 404);
assert.equal(missing.headers.get('access-control-allow-origin'), '*');
assert.equal(
  (await fetch(base + '/api/v1/reviews?company=one&company=two')).status,
  400,
);
const widget = await fetch(base + '/embed/reviews?company=missing');
assert.equal(widget.status, 404);
assert.equal(widget.headers.get('x-frame-options'), null);
assert.ok(
  widget.headers.get('content-security-policy').includes("default-src 'none'"),
);
console.log('Business integration checks passed');
for (const [path, text] of [
  ['/about', 'Who makes the decisions?'],
  ['/accessibility', 'Keyboard navigation'],
  ['/services', 'Research services and tools'],
  ['/terms', 'Use of research'],
  ['/contact', 'Contact, replies and corrections'],
  [
    '/buyer-checklist?type=Hindi%20oud%20oil&country=IN',
    '/guides/oud-agarwood-evaluation',
  ],
  ['/buyer-checklist?country=IN', 'References listed for'],
  ['/buyer-checklist?country=BT', 'General guidance only'],
  ['/buyer-checklist?country=BT', '/country/BTN/year/2023/tradeflow/Imports/partner/ALL/product/330300'],
  ['/buyer-checklist?country=IN', '/country/IND/year/2024/tradeflow/Imports/partner/ALL/product/330290'],
  ['/buyer-checklist?country=SS', 'https://brs.eservices.gov.ss/'],
  ['/buyer-checklist?country=BD', 'Trade volume remains unknown'],
  ['/buyer-checklist?country=ZZ&type=missing', 'unknown selection'],
  ['/product-types?q=oudh', 'Hindi oud oil'],
]) {
  const r = await fetch(base + path);
  const html = await r.text();
  assert.equal(r.status, 200, path);
  assert.ok(html.includes(text), path + ' missing ' + text);
  if (path.includes('?')) assert.match(html, /name="robots"[^>]*noindex/);
}
const staff = await fetch(base + '/admin/readiness', { redirect: 'manual' });
assert.ok([303, 307, 308].includes(staff.status));
console.log('Portal, buyer checklist and private readiness checks passed');

const privateEvidence = await fetch(base + '/admin/evidence', {redirect:'manual'});
assert.ok([303,307,308].includes(privateEvidence.status),'Anonymous source register access denied');

const privateLab = await fetch(base + '/admin/measurements',{redirect:'manual'});assert.ok([303,307,308].includes(privateLab.status),'Anonymous laboratory access denied');

const privateVault = await fetch(base+'/admin/vault',{redirect:'manual'});assert.ok([303,307,308].includes(privateVault.status));
assert.equal((await fetch(base+'/api/admin/evidence-files/1')).status,404);

for(const path of ['/admin/cases','/admin/catalogue','/account/submissions'])assert.ok([303,307,308].includes((await fetch(base+path,{redirect:'manual'})).status));
