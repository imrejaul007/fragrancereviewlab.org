import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { disclosures } from '../lib/disclosures.mjs';
const read = (name) =>
  JSON.parse(
    readFileSync(
      new URL('../content/' + name + '.json', import.meta.url),
      'utf8',
    ),
  );
test('every catalogue type has a question and a resolvable guidance route', () => {
  const { topics, checks } = read('buyer-topics');
  const groups = read('industry-product-taxonomy').groups;
  const names = groups.flatMap((g) => g.types.map((t) => t.name));
  assert.deepEqual(Object.keys(topics).sort(), names.sort());
  const methods = read('product-research-types');
  const guides = [
    'guides-foundation',
    'guides-buyers',
    'guides-specialist',
  ].flatMap(read);
  for (const g of groups) {
    assert.ok(checks[g.category]?.length > 60);
    for (const type of g.types) {
      const ref = topics[type.name];
      const slug = ref.startsWith('guide:')
        ? ref.slice(6)
        : methods.find((m) => m.id === ref)?.guide;
      assert.ok(
        guides.some((t) => t.slug === slug),
        type.name,
      );
      assert.equal(type.rating, null);
    }
  }
});
test('privacy and research require separate disclosed information', () => {
  const env = {
    PUBLIC_OPERATOR: 'Operator',
    PUBLIC_JURISDICTION: 'Example',
    CONTACT_EMAIL: 'contact@example.invalid',
    GOVERNANCE_APPROVED: 'true',
    PRIVACY_APPROVED: 'true',
    MAIL_WEBHOOK_SECRET: 'test-value',
  };
  assert.equal(disclosures(env).privacy, false);
  assert.equal(disclosures(env).governance, false);
  const full = {
    ...env,
    PUBLIC_OWNERSHIP: 'A',
    PUBLIC_FUNDING: 'B',
    PUBLIC_REVIEW_PANEL: 'C',
    PUBLIC_RETENTION: 'D',
  };
  assert.equal(disclosures(full).governance, true);
  assert.equal(disclosures(full).privacy, true);
  assert.equal(
    disclosures({ ...full, CONTACT_EMAIL: 'bad@host?subject=hi.com' }).contact,
    null,
  );
  assert.equal(
    disclosures({ ...full, PUBLIC_REVIEW_PANEL: ' ' }).governance,
    false,
  );
  assert.equal(
    disclosures({ ...full, PRIVACY_APPROVED: 'false' }).privacy,
    false,
  );
  assert.ok(!JSON.stringify(disclosures(full)).includes('test-value'));
});
