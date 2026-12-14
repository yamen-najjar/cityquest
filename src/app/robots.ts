import type { MetadataRoute } from 'next';
import { locales } from '@/i18n/config';
import { siteUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{
      userAgent: '*',
      // Crawlers need to see the noindex on this exact screen, not on other game paths.
      allow: ['/', ...locales.map(l => `/${l}/play/marktbel$`)],
      disallow: ['/api/', '/*/play/', '/*/dashboard'],
    }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
