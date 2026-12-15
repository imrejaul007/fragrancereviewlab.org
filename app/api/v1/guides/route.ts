import { matches } from '../../../../lib/terms.mjs';
import { absolute, unavailable } from '../../../../lib/site.mjs';
import { approvedGuides } from '../../../../lib/guide-publication';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const slug = (url.searchParams.get('slug') ?? '').slice(0, 100),
      q = (url.searchParams.get('q') ?? '').slice(0, 100).toLowerCase();
    const guides = (await approvedGuides())
      .filter(
        (g) =>
          (!slug || g.slug === slug) &&
          (!q || matches([g.title, g.summary, g.category].join(' '), q)),
      )
      .map((g) => ({ ...g, url: absolute('/guides/' + g.slug) }));
    return Response.json(
      {
        type: 'approved_educational_guidance',
        notResearchFindings: true,
        guides,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return unavailable();
  }
}
