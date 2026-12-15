import { publishedGuidance, validFilters } from '../../../../lib/education';
import { unavailable } from '../../../../lib/site.mjs';

export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const country = params.get('country') ?? '';
  if (!validFilters(params, ['slug','q','category','country']) ||
      (country && !/^[a-z]{2}$/i.test(country)))
    return Response.json({ error: 'Invalid guide filters' }, { status: 400 });
  try {
    const guides = await publishedGuidance(
      params.get('q') ?? '', params.get('category') ?? '', country, params.get('slug') ?? '',
    );
    return Response.json(
      { type: 'approved_educational_guidance', notResearchFindings: true, guides },
      { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
    );
  } catch {
    return unavailable();
  }
}
