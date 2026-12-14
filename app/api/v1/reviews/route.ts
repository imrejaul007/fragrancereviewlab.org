import { publicFeed, publicHeaders } from '../../../../lib/public-reviews';
export const dynamic = 'force-dynamic';
const cors = {
  ...publicHeaders,
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Expose-Headers': 'Retry-After',
};
export function OPTIONS() {
  return new Response(null, { status: 204, headers: cors });
}
export async function GET(req: Request) {
  const result = await publicFeed(req);
  const headers = new Headers(cors);
  if (result.status === 429 || result.status === 503)
    headers.set('Retry-After', result.status === 429 ? '1' : '30');
  return Response.json(
    result.status === 200 ? result.data : { error: result.error },
    { status: result.status, headers },
  );
}
