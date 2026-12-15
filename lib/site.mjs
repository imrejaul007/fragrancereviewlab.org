export function validateOrigin(value) {
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  )
    throw new Error(
      'PUBLIC_ORIGIN must be an HTTPS origin or local development origin',
    );
  return url.origin;
}
export const siteOrigin = validateOrigin(
  process.env.PUBLIC_ORIGIN || 'https://fragrancereviewlab.org',
);
export const absolute = (path) => siteOrigin + path;
export const visible = () => process.env.PUBLIC_DISPLAY_ENABLED !== 'false';
export const outageHeaders = {
  'Cache-Control': 'no-store',
  'Retry-After': '60',
};
export const unavailable = () =>
  Response.json(
    { error: 'Research temporarily unavailable' },
    { status: 503, headers: outageHeaders },
  );
