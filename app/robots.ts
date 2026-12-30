import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin/', '/api/', '/messages', '/profile', '/settings'] },
    sitemap: 'https://www.spintradehub.com/sitemap.xml',
  };
}
