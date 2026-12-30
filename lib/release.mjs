import { validateOrigin } from './site.mjs';

export function checkRelease(origin, builtOrigin, revision, runtimeRevision) {
  if (validateOrigin(builtOrigin) !== origin) throw Error('Origin mismatch');
  if (runtimeRevision && runtimeRevision !== revision) throw Error('Revision mismatch');
  if (revision === 'unknown') return null;
  if (typeof revision !== 'string' || !/^[a-f0-9]{40}$/.test(revision))
    throw Error('Invalid release revision');
  return revision;
}
