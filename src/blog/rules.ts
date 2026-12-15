// Pure, Astro-free rules and helpers for articles so unit tests can exercise them directly.
import { DEFAULT_AUTHOR, HOME_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '~/site';

/** lower-case words joined by hyphens: a file name, a slug and a tag all look like this. */
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Top-level route segments that an article file name cannot collide with. */
export const RESERVED_SLUGS = new Set([
  'tag',
  'tags',
  'media',
  'rss',
  'sitemap',
  'robots',
  'llms',
  '404',
]);

export function validateSlug(slug: string, file: string): void {
  if (!SLUG.test(slug)) {
    throw new Error(
      `${file}: the file name is the URL and must be lower-case-hyphenated (e.g. my-first-article.md).`,
    );
  }
  if (RESERVED_SLUGS.has(slug)) {
    throw new Error(`${file}: "${slug}" is reserved and cannot be used as an article slug.`);
  }
}

/** Block tags whose surrounding whitespace means nothing. Never one that can sit inside <pre>. */
const BLOCK = 'table|thead|tbody|tr|th|td|ul|ol|li|blockquote|figure|figcaption|p|h[1-6]|hr|aside|div';

/**
 * Finish rendered article HTML:
 * - add a `#` anchor link to every h2–h4 with an id
 * - add `loading="lazy" decoding="async"` to `<img>` tags without explicit loading
 * - wrap `<table>` in a horizontal scroll container
 */
export function finishHtml(html: string): string {
  return html
    .replace(new RegExp(`>\\s+<(/?(?:${BLOCK})\\b)`, 'g'), '><$1')
    .replace(new RegExp(`(</?(?:${BLOCK})\\b[^>]*>)\\s+<`, 'g'), '$1<')
    .replace(
      /<h([234]) id="([^"]+)">([\s\S]*?)<\/h\1>/g,
      (_, level, id, inner) =>
        `<h${level} id="${id}">${inner}<a class="anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a></h${level}>`,
    )
    .replace(/<img(?![^>]*\bloading=)/g, '<img loading="lazy" decoding="async"')
    .replace(/<table>/g, '<div class="table"><table>')
    .replace(/<\/table>/g, '</table></div>');
}

/**
 * Find relative image paths or image imports in Markdown/MDX source (ignoring fenced and inline
 * code). Images live under `public/media/<slug>/...` and are referenced by absolute path so the
 * static build needs no image-processing runtime.
 */
export function relativeImages(source: string): string[] {
  const text = source
    .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, '')
    .replace(/`[^`\n]*`/g, '');
  const isLocalRelative = (path: string) => !/^(\/(?!\/)|https?:)/.test(path);
  const found = [
    ...[...text.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)/g)].map((m) => m[1]),
    ...[...text.matchAll(/\bsrc\s*=\s*["']([^"']+)["']/g)].map((m) => m[1]),
  ].filter(isLocalRelative);
  const imported = [
    ...text.matchAll(/^\s*import\s[^\n]*?from\s*["']([^"']+\.(?:png|jpe?g|webp|gif|avif|svg))["']/gim),
  ].map((m) => m[1]);
  return [...new Set([...found, ...imported])];
}

/** Approximate reading time in minutes (220 wpm, minimum 1). */
export function readingTimeMinutes(source: string): number {
  const plain = source
    .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#*_~`[\]()>-]/g, ' ');
  const words = plain.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const DATE_FMT = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export function formatDate(date: Date): string {
  return DATE_FMT.format(date);
}

export function absolute(path: string, base: string = SITE_URL): string {
  if (/^https?:\/\//.test(path)) return path;
  const cleanBase = base.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface ArticleLdInput {
  slug: string;
  title: string;
  description: string;
  date: Date;
  updated?: Date;
  author?: string;
  tags: string[];
  image?: string;
}

export function articleJsonLd(article: ArticleLdInput, base: string = SITE_URL): Record<string, unknown> {
  const url = absolute(`/${article.slug}/`, base);
  const authorName = article.author ?? DEFAULT_AUTHOR;
  const posting: Record<string, unknown> = {
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.description,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    datePublished: isoDate(article.date),
    dateModified: isoDate(article.updated ?? article.date),
    author: {
      '@type': article.author ? 'Person' : 'Organization',
      name: authorName,
    },
    publisher: {
      '@type': 'Organization',
      name: 'ADI',
      url: HOME_URL,
    },
  };
  if (article.tags.length > 0) posting.keywords = article.tags.join(', ');
  if (article.image) posting.image = absolute(article.image, base);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      posting,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE_NAME, item: absolute('/', base) },
          { '@type': 'ListItem', position: 2, name: article.title, item: url },
        ],
      },
    ],
  };
}

export function blogIndexJsonLd(base: string = SITE_URL): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: absolute('/', base),
    publisher: {
      '@type': 'Organization',
      name: 'ADI',
      url: HOME_URL,
    },
  };
}
