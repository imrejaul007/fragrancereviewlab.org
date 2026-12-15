import test from 'node:test';
import assert from 'node:assert/strict';
import { migrationManifest, schemaMatches } from '../lib/schema.mjs';
test('readiness detects missing, modified and unexpected schema versions', () => {
  const rows = migrationManifest();
  assert.ok(rows.some((row) => row.name === '010_investigations.sql'));
  assert.ok(rows.some((row) => row.name === '009_record_revision.sql'));
  assert.ok(schemaMatches(rows, [...rows]));
  assert.equal(schemaMatches(rows, rows.slice(0, -1)), false);
  assert.equal(schemaMatches(rows, [...rows, rows[0]]), false);
  assert.equal(
    schemaMatches(rows, [
      { ...rows[0], checksum: 'changed' },
      ...rows.slice(1),
    ]),
    false,
  );
  assert.equal(schemaMatches([], []), false);
});
