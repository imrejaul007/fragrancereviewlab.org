import { publicRecord } from '../../../../../../lib/records';
import { unavailable } from '../../../../../../lib/site.mjs';

export const dynamic = 'force-dynamic';
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ kind: string; slug: string }> },
) {
  const { kind, slug } = await params;
  try {
    const record = await publicRecord(kind, slug);
    return Response.json(
      record ? { version: 1, record } : { error: 'Record unavailable' },
      {
        status: record ? 200 : 404,
        headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
      },
    );
  } catch {
    return unavailable();
  }
}
