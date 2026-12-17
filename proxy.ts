import { NextRequest, NextResponse } from 'next/server';
import { section } from './lib/catalog';
import { query } from './lib/db';
import { outageHeaders, visible } from './lib/site.mjs';
// Check before React streams headers. Keep static education and staff recovery reachable.
export async function proxy(req: NextRequest) {
  const [, first] = req.nextUrl.pathname.split('/');
  const records =
    !!section(first) || ['compare', 'sitemap.xml', 'sitemaps', 'markets'].includes(first);
  const guides = ['guides', 'reviewed-guides', 'faq', 'languages', 'markets'].includes(
    first,
  );
  if (!records && !guides) return NextResponse.next();
  try {
    if (!visible()) throw Error('Paused');
    if (records) await query('SELECT 1 FROM records LIMIT 1');
    if (
      process.env.PUBLICATION_ENABLED === 'true' &&
      (guides || first === 'sitemap.xml')
    )
      await query('SELECT 1 FROM guide_reviews LIMIT 1');
    return NextResponse.next();
  } catch {
    return new NextResponse(
      'Research is temporarily unavailable. Please try again shortly.',
      {
        status: 503,
        headers: {
          ...outageHeaders,
          'Content-Type': 'text/plain; charset=utf-8',
        },
      },
    );
  }
}
export const config = { matcher: ['/((?!_next/|api/|admin/|embed/).*)'] };
