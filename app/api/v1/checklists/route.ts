import { publishedChecklists, validFilters } from '../../../../lib/education';
import { unavailable } from '../../../../lib/site.mjs';

export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  if (!validFilters(params, ['locale','q']))
    return Response.json({ error: 'Invalid checklist filters' }, { status: 400 });
  try {
    const checklists = await publishedChecklists(params.get('locale') ?? '', params.get('q') ?? '');
    return Response.json(
      { type: 'approved_translated_checklists', notResearchFindings: true, checklists },
      { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
    );
  } catch {
    return unavailable();
  }
}
