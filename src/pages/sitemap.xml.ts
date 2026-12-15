import type { APIRoute } from 'astro';
import { published, tags } from '~/blog/posts';
import { absolute, escapeXml, isoDate } from '~/blog/rules';

export const GET: APIRoute = async () => {
  const list = await published();
  const hubs = await tags();

  const pages: { path: string; modified?: string }[] = [
    { path: '/' },
    ...list.map((article) => ({
      path: article.url,
      modified: isoDate(article.data.updated ?? article.data.date),
    })),
    ...hubs.map((hub) => ({ path: `/tag/${hub.slug}/` })),
  ];

  const urls = pages
    .map(
      ({ path, modified }) =>
        `  <url><loc>${escapeXml(absolute(path))}</loc>${modified ? `<lastmod>${modified}</lastmod>` : ''}</url>`,
    )
    .join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
