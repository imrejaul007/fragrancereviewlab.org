import { sitemap } from '../../../lib/maps';
import { unavailable } from '../../../lib/site.mjs';
export const dynamic = 'force-dynamic';
export async function GET(
  _: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  try {
    return await sitemap((await params).file);
  } catch {
    return unavailable();
  }
}
