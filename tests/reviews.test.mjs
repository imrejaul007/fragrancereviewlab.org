import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed, readFeed } from '../lib/review-feed.mjs';
import { renderWidget } from '../lib/review-widget.mjs';

const input = (s, w = false) => parseFeed(new URLSearchParams(s), w);
test('review query rejects ambiguous or unsupported selectors', () => {
  for (const q of [
    '',
    'product=x',
    'company=a&company=b',
    'company=a&product=',
    'company=../private',
    'company=a&limit=21',
    'company=a&limit=0',
    'company=a&before=9223372036854775808',
    'company=a&before=-1',
    'company=a&rating=5',
    'company=a&limit=2.5',
    'company=a&callback=bad',
  ])
    assert.equal(input(q), null, q);
  for (const q of [
    'company=a&theme=red',
    'company=a&format=toString',
    'company=a&before=3',
  ])
    assert.equal(input(q, true), null);
  assert.equal(input('company=x&product=y&limit=20').limit, 20);
  assert.equal(input('company=x&format=reviews', true).limit, 3);
});
test('widgets escape stored markup, show missing data and distinguish trust from ratings', async () => {
  const request = input('company=a&format=reviews', true);
  const data = await readFeed(
    request,
    async () => [
      {
        company_title: 'A',
        company_slug: 'a',
        company_affiliation: 'Affiliated merchant',
        title: '<img src=x>',
        kind: 'company',
        slug: 'a',
        summary: '<b>bad</b>',
        affiliation: 'A & B',
        assessment: { score: 0, coverage: 95 },
        items: [
          {
            body: '</p><script>alert(1)</script>',
            rating: 1,
            purchase_status: 'unverified',
            created_at: '2026-01-01',
            email: 'private@example.com',
          },
        ],
        total: 1,
        average: 1,
        verified: 0,
        shared: 1,
      },
    ],
    'https://example.org',
  );
  assert.ok(!JSON.stringify(data).includes('private@example.com'));
  assert.equal(data.trustIndex, null, 'unsubstantiated stored rating');
  data.trustIndex = { score: 0, coverage: 95 };
  const html = renderWidget({ data, input: request });
  assert.ok(!/<script|<img/.test(html));
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /0 \/ 100/);
  assert.match(html, /1.00 \/ 5/);
  data.community.count = 0;
  data.community.average = null;
  data.trustIndex = null;
  data.reviews = [];
  const empty = renderWidget({ data, input: request });
  assert.match(empty, /No community reviews yet/);
  assert.match(empty, /Not rated/);
  assert.ok(!empty.includes('0.00 / 5'));
});

test('every widget format exposes company affiliation including a product badge', async () => {
  const query=async()=>[{company_title:'A',company_slug:'a',company_affiliation:'Affiliated <merchant>',
    title:'Test product',kind:'product',slug:'product',summary:'Fixture',
    affiliation:'Not assessed',items:[],total:0,average:null,verified:0,shared:0}];
  for(const format of ['badge','summary','reviews']){
    const request=input('company=a&product=product&format='+format,true);
    const data=await readFeed(request,query,'https://example.org');
    assert.equal(data.company.affiliation,'Affiliated <merchant>');
    const html=renderWidget({data,input:request});
    assert.match(html,/Affiliation · Not assessed/);
    assert.match(html,/Company affiliation · Affiliated &lt;merchant&gt;/);
  }
});
