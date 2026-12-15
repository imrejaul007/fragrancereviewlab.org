import { search } from '../../../../lib/records';
import { unavailable } from '../../../../lib/site.mjs';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const offset = p.get('offset') ?? '0',
    after = p.get('after') ?? '0';
  if (
    (p.has('after') && p.has('offset')) ||
    !/^\d{1,10}$/.test(offset) ||
    !/^\d{1,19}$/.test(after) ||
    BigInt(after) > 9223372036854775807n
  )
    return Response.json(
      { error: 'Use one valid offset or after cursor' },
      { status: 400 },
    );
  try {
    const result = await search({
      kind: p.get('kind') ?? '',
      country: p.get('country') ?? '',
      category: p.get('category') ?? '',
      q: p.get('q') ?? '',
      offset: Number(offset),
      after,
    });
    return Response.json(
      {
        version: 1,
        ...result,
        nextOffset: p.has('after') ? null : result.nextOffset,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return unavailable();
  }
}
