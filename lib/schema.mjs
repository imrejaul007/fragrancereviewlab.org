import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

export function migrationManifest() {
  const dir = join(process.cwd(), 'db');
  const files = readdirSync(dir)
    .filter((name) => name.endsWith('.sql'))
    .sort();
  if (!files.length) throw Error('No schema migrations found');
  return files.map((name, index) => {
    if (!name.startsWith(String(index + 1).padStart(3, '0') + '_'))
      throw Error('Out of sequence migration ' + name);
    const checksum = createHash('sha256')
      .update(readFileSync(join(dir, name)))
      .digest('hex');
    return { name, checksum };
  });
}
export function schemaMatches(expected, applied) {
  return (
    expected.length > 0 &&
    expected.length === applied.length &&
    expected.every(
      (row, i) =>
        row.name === applied[i].name && row.checksum === applied[i].checksum,
    )
  );
}
