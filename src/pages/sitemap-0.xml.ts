import type { APIRoute } from 'astro';
import { SITE } from '@/data/site';
import { allBrands, allGuides, publishedArticles } from '@/lib/data';

interface SitemapEntry {
  loc: string;
  lastmod: string;
}

export const GET: APIRoute = () => {
  const staticPaths: Array<[string, string]> = [
    ['/', SITE.dataSnapshotDate],
    ['/rankings/', SITE.dataSnapshotDate],
    ['/plans/', SITE.dataSnapshotDate],
    ['/brands/', SITE.dataSnapshotDate],
    ['/compare/', SITE.dataSnapshotDate],
    ['/guides/', SITE.dataSnapshotDate],
    ['/protocols/', SITE.dataSnapshotDate],
    ['/troubleshooting/', SITE.dataSnapshotDate],
    ['/articles/', SITE.dataSnapshotDate],
    ['/faq/', SITE.dataSnapshotDate],
    ['/about/', SITE.dataSnapshotDate],
    ['/methodology/', SITE.dataSnapshotDate],
    ['/disclosure/', SITE.dataSnapshotDate],
    ['/privacy/', SITE.dataSnapshotDate],
    ['/disclaimer/', SITE.dataSnapshotDate],
    ['/contact/', SITE.dataSnapshotDate]
  ];

  const entries: SitemapEntry[] = [
    ...staticPaths.map(([p, d]) => ({ loc: `${SITE.domain}${p}`, lastmod: d })),
    ...allBrands.map((b) => ({
      loc: `${SITE.domain}/brands/${b.slug}/`,
      lastmod: b.lastVerifiedAt
    })),
    ...allGuides.map((g) => ({
      loc: `${SITE.domain}/${g.category}/${g.slug}/`,
      lastmod: g.dateModified
    })),
    ...publishedArticles.map((a) => ({
      loc: `${SITE.domain}/articles/${a.slug}/`,
      lastmod: a.dateModified
    }))
  ];

  const xmlItems = entries
    .map(
      (e) => `  <url>
    <loc>${e.loc}</loc>
    <lastmod>${e.lastmod}</lastmod>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlItems}
</urlset>
`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' }
  });
};
