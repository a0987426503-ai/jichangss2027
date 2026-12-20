import type { APIRoute } from 'astro';
import { SITE } from '@/data/site';
import { allGuides, publishedArticles } from '@/lib/data';

function escXml(s: string) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const GET: APIRoute = () => {
  const items = [
    ...publishedArticles.map((a) => {
      const url = `${SITE.domain}/articles/${a.slug}/`;
      return `    <item>
      <title>${escXml(a.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escXml(a.description)}</description>
      <pubDate>${new Date(`${a.datePublished}T00:00:00+08:00`).toUTCString()}</pubDate>
    </item>`;
    }),
    ...allGuides.map((g) => {
      const url = `${SITE.domain}/${g.category}/${g.slug}/`;
      return `    <item>
      <title>${escXml(g.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${escXml(g.description)}</description>
      <pubDate>${new Date(`${g.datePublished}T00:00:00+08:00`).toUTCString()}</pubDate>
    </item>`;
    })
  ].join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escXml(SITE.name)}</title>
    <link>${SITE.url}</link>
    <description>${escXml(SITE.description)}</description>
    <language>zh-CN</language>
    <atom:link href="${SITE.domain}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' }
  });
};
