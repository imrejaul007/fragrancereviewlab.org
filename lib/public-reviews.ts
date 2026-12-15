import { ratingsReady } from './editorial';
import { query } from './db';
import { parseFeed, readFeed } from './review-feed.mjs';

import { siteOrigin, visible } from './site.mjs';
export const publicOrigin = () => siteOrigin;
export const publicHeaders = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex',
  'X-Content-Type-Options': 'nosniff',
};

// Shed excess work before taking a database connection. Per-client limits belong
// at the trusted ingress, where the remote address cannot be spoofed by a caller.
let second = 0,
  requests = 0;
export async function publicFeed(req: Request, embed = false) {
  if (!visible())
    return { status: 503, error: 'Reviews temporarily paused.' } as const;
  const input = parseFeed(new URL(req.url).searchParams, embed);
  if (!input)
    return { status: 400, error: 'Invalid review parameters.' } as const;
  const now = Math.floor(Date.now() / 1000);
  if (now !== second) {
    second = now;
    requests = 0;
  }
  if (++requests > 100)
    return { status: 429, error: 'Please retry shortly.' } as const;
  try {
    const data = await readFeed(input, query, publicOrigin());
    if (!data)
      return {
        status: 404,
        error: 'No published profile matches this selection.',
      } as const;
    return {
      status: 200,
      data: ratingsReady() ? data : { ...data, trustIndex: null },
      input,
    } as const;
  } catch {
    return {
      status: 503,
      error: 'Reviews are temporarily unavailable.',
    } as const;
  }
}
