import type { MetadataRoute } from 'next';
import { APP_URL } from '@/lib/config';

/**
 * Only the landing page is public. Estate pages live under /{org}, which robots.txt cannot name,
 * so their layout sends noindex instead; the fixed private paths are blocked here.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/verify/', '/healthz'] }],
    sitemap: `${APP_URL}/sitemap.xml`,
    host: APP_URL,
  };
}
