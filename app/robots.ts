import { absolute } from '../lib/site.mjs';
import type { MetadataRoute } from 'next';
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/account'] },
    sitemap: absolute('/sitemap.xml'),
  };
}
