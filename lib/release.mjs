import { validateOrigin } from './site.mjs';

export function checkRelease(origin, builtOrigin, revision, runtimeRevision) {
  // Local integration tests start an unversioned build on multiple loopback ports.
  const local = value => ['127.0.0.1','[::1]','localhost'].includes(new URL(validateOrigin(value)).hostname);
  if (validateOrigin(builtOrigin) !== origin &&
      !(revision === 'unknown' && local(origin) && local(builtOrigin)))
    throw Error('Origin mismatch');
  if (runtimeRevision && runtimeRevision !== revision) throw Error('Revision mismatch');
  if (revision === 'unknown') return null;
  if (typeof revision !== 'string' || !/^[a-f0-9]{40}$/.test(revision))
    throw Error('Invalid release revision');
  return revision;
}
