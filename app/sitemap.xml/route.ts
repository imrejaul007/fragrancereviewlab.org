import { sitemap } from '../../lib/maps';
import { unavailable } from '../../lib/site.mjs';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    return await sitemap();
  } catch {
    return unavailable();
  }
}
