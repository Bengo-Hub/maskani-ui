import type { MetadataRoute } from 'next';
import { APP_URL } from '@/lib/config';

/** The landing page is the only public page; homes for sale are listed by the marketplace site. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${APP_URL}/`, changeFrequency: 'monthly', priority: 1 }];
}
