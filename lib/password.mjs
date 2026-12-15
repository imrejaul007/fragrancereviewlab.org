import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export function password(value) {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(value, salt, 64).toString('hex');
}

export function verify(value, encoded) {
  if (!/^[0-9a-f]{32}:[0-9a-f]{128}$/.test(encoded)) return false;
  const [salt, key] = encoded.split(':');
  return timingSafeEqual(Buffer.from(key, 'hex'), scryptSync(value, salt, 64));
}
