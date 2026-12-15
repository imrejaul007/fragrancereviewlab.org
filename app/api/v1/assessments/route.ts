import { credibility } from '../../../../lib/records';
import { unavailable } from '../../../../lib/site.mjs';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get('slug');
  if (!slug) return Response.json({ error: 'slug required' }, { status: 400 });
  try {
    const r = await credibility(slug);
    return r
      ? Response.json(r)
      : Response.json({ error: 'Not found' }, { status: 404 });
  } catch {
    return unavailable();
  }
}
