import { siteOrigin } from '../../../lib/site.mjs';
import { section } from '../../../lib/catalog';
import { query } from '../../../lib/db';
const sections = new Set([
  'home',
  'about',
  'services',
  'buyer-checklist',
  'contact',
  'accessibility',
  'terms',
  'coverage',
  'compare',
  'sources',
  'faq',
  'guides',
  'reviewed-guides',
  'languages',
  'product-research',
  'research-questions',
  'business',
  'methodology',
  'product-types',
  'open-data',
]);
export async function POST(req: Request) {
  if (
    process.env.METRICS_ENABLED !== 'true' ||
    req.headers.get('origin') !== siteOrigin
  )
    return new Response(null, { status: 403 });
  if (
    !req.headers.get('content-type')?.startsWith('application/json') ||
    Number(req.headers.get('content-length')) > 256
  )
    return new Response(null, { status: 400 });
  const body = await req.json().catch(() => null);
  if (
    !body ||
    typeof body.section !== 'string' ||
    (!sections.has(body.section) && !section(body.section)) ||
    !['page', 'search', 'empty', 'compare', 'source', 'review'].includes(
      body.event,
    )
  )
    return new Response(null, { status: 400 });
  try {
    await query(
      "INSERT INTO daily_metrics(day,section,event,total) VALUES((now() AT TIME ZONE 'UTC')::date,$1,$2,1) ON CONFLICT(day,section,event) DO UPDATE SET total=daily_metrics.total+1",
      [body.section, body.event],
    );
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
