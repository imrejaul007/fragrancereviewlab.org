import { changes, validCursor } from '../../../../lib/changes';
import { unavailable } from '../../../../lib/site.mjs';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const before = params.get('before') ?? undefined;
  if (params.size && (params.size !== 1 || !validCursor(before)))
    return Response.json(
      { error: 'Use a single positive before cursor' },
      { status: 400 },
    );
  try {
    return Response.json(
      { version: 1, ...(await changes(before)) },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return unavailable();
  }
}
