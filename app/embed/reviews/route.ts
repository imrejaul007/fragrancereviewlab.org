import { publicFeed, publicHeaders } from '../../../lib/public-reviews';
import { renderWidget } from '../../../lib/review-widget.mjs';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const result = await publicFeed(req, true);
  return new Response(renderWidget(result), {
    status: result.status,
    headers: {
      ...publicHeaders,
      'Content-Type': 'text/html; charset=utf-8',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy':
        "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors https: http:; base-uri 'none'; form-action 'none'; sandbox allow-popups allow-popups-to-escape-sandbox",
    },
  });
}
