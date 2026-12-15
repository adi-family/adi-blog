import type { APIRoute } from 'astro';
import { published } from '~/blog/posts';
import { absolute, isoDate } from '~/blog/rules';
import { DOCS_URL, HOME_URL, SITE_DESCRIPTION, SITE_NAME, STORE_URL } from '~/site';

export const GET: APIRoute = async () => {
  const list = await published();
  const lines: string[] = [
    `# ${SITE_NAME}`,
    '',
    `> ${SITE_DESCRIPTION}`,
    '',
    `- Home: ${HOME_URL}`,
    `- Store: ${STORE_URL}`,
    `- Docs: ${DOCS_URL}`,
    `- RSS: ${absolute('/rss.xml')}`,
    '',
    '## Articles',
    '',
  ];

  if (list.length === 0) {
    lines.push('No articles published yet.');
  } else {
    for (const article of list) {
      lines.push(
        `- [${article.data.title}](${absolute(article.url)}) (${isoDate(article.data.date)}): ${article.data.description}`,
      );
    }
  }
  lines.push('');

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
