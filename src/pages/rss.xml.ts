import type { APIRoute } from 'astro';
import { published } from '~/blog/posts';
import { absolute, escapeXml } from '~/blog/rules';
import { SITE_DESCRIPTION, SITE_NAME } from '~/site';

export const GET: APIRoute = async () => {
  const list = await published();
  const items = list
    .map((article) => {
      const link = absolute(article.url);
      const pubDate = article.data.date.toUTCString();
      const cats = article.data.tags
        .map((t) => `      <category>${escapeXml(t)}</category>`)
        .join('\n');
      return [
        '    <item>',
        `      <title>${escapeXml(article.data.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <description>${escapeXml(article.data.description)}</description>`,
        cats,
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(SITE_NAME)}</title>`,
    `    <link>${escapeXml(absolute('/'))}</link>`,
    `    <description>${escapeXml(SITE_DESCRIPTION)}</description>`,
    '    <language>en</language>',
    `    <atom:link href="${escapeXml(absolute('/rss.xml'))}" rel="self" type="application/rss+xml" />`,
    items,
    '  </channel>',
    '</rss>',
    '',
  ]
    .filter((line, idx, arr) => !(line === '' && idx < arr.length - 1 && arr[idx - 1]?.includes('atom:link')))
    .join('\n');

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
};
