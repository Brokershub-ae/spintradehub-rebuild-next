import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://www.spintradehub.com';
  return [
    '', '/feed', '/network', '/about', '/contact', '/features', '/brand-partners', '/faq', '/terms', '/compare', '/assessment', '/accessibility', '/quote',
  ].map(path => ({
    url: `${base}${path}`,
    changeFrequency: path === '/feed' ? 'daily' : 'weekly',
    priority: path === '' ? 1 : path === '/feed' ? 0.9 : 0.6,
  }));
}
