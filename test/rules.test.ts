import { describe, expect, test } from 'bun:test';
import {
  absolute,
  articleJsonLd,
  escapeXml,
  finishHtml,
  formatDate,
  isoDate,
  readingTimeMinutes,
  relativeImages,
  validateSlug,
} from '../src/blog/rules';

describe('validateSlug', () => {
  test('accepts lower-case hyphenated slugs', () => {
    expect(() => validateSlug('per-instance-pricing', 'per-instance-pricing.md')).not.toThrow();
    expect(() => validateSlug('v2-release', 'v2-release.mdx')).not.toThrow();
  });

  test('rejects uppercase, spaces, underscores, and reserved slugs', () => {
    expect(() => validateSlug('My-Article', 'My-Article.md')).toThrow();
    expect(() => validateSlug('bad_slug', 'bad_slug.md')).toThrow();
    expect(() => validateSlug('tag', 'tag.md')).toThrow();
    expect(() => validateSlug('rss', 'rss.md')).toThrow();
    expect(() => validateSlug('404', '404.md')).toThrow();
  });
});

describe('relativeImages', () => {
  test('ignores absolute /media/ paths, https URLs, and code blocks', () => {
    const md = [
      '![ok](/media/demo/cover.webp)',
      '![remote](https://example.com/a.png)',
      '<Figure src="/media/demo/arch.webp" width={1200} height={630} alt="arch" />',
      '```md',
      '![example](./relative-inside-code.png)',
      '```',
      'Inline `![inline](./also-ignored.png)`',
    ].join('\n');
    expect(relativeImages(md)).toEqual([]);
  });

  test('flags relative markdown images, relative src attributes, and image imports', () => {
    const mdx = [
      'import pic from "./diagram.png";',
      '![bad](./local.webp)',
      '<Figure src="images/shot.png" width={800} height={600} alt="shot" />',
    ].join('\n');
    expect(relativeImages(mdx).sort()).toEqual(['./diagram.png', './local.webp', 'images/shot.png']);
  });
});

describe('finishHtml', () => {
  test('adds heading anchors, lazy img attrs, and table scroll wrappers', () => {
    const input = '<h2 id="intro">Intro</h2>\n<p><img src="/media/a.webp" alt="a"></p>\n<table><tr><td>1</td></tr></table>';
    const out = finishHtml(input);
    expect(out).toContain('<h2 id="intro">Intro<a class="anchor" href="#intro" aria-hidden="true" tabindex="-1">#</a></h2>');
    expect(out).toContain('<img loading="lazy" decoding="async" src="/media/a.webp" alt="a">');
    expect(out).toContain('<div class="table"><table><tr><td>1</td></tr></table></div>');
  });
});

describe('readingTimeMinutes & dates & xml', () => {
  test('computes reading time with minimum 1 minute', () => {
    expect(readingTimeMinutes('short text')).toBe(1);
    expect(readingTimeMinutes('word '.repeat(660))).toBe(3);
  });

  test('formats dates in UTC', () => {
    const d = new Date('2026-12-15T00:00:00Z');
    expect(isoDate(d)).toBe('2026-12-15');
    expect(formatDate(d)).toBe('Dec 15, 2026');
  });

  test('escapes XML entities and resolves absolute URLs', () => {
    expect(escapeXml(`a & b <c> "d" 'e'`)).toBe('a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos;');
    expect(absolute('/hello/', 'https://blog.withadi.dev/')).toBe('https://blog.withadi.dev/hello/');
    expect(absolute('https://example.com/x', 'https://blog.withadi.dev')).toBe('https://example.com/x');
  });

  test('builds valid BlogPosting + BreadcrumbList JSON-LD', () => {
    const ld = articleJsonLd(
      {
        slug: 'hello-world',
        title: 'Hello world',
        description: 'A test article description that is long enough for schema validation.',
        date: new Date('2026-12-15T00:00:00Z'),
        tags: ['releases'],
        image: '/media/hello-world/cover.webp',
      },
      'https://blog.withadi.dev',
    );
    expect(ld['@context']).toBe('https://schema.org');
    const graph = ld['@graph'] as Record<string, unknown>[];
    expect(graph).toHaveLength(2);
    expect(graph[0]['@type']).toBe('BlogPosting');
    expect(graph[0]['url']).toBe('https://blog.withadi.dev/hello-world/');
    expect(graph[0]['image']).toBe('https://blog.withadi.dev/media/hello-world/cover.webp');
    expect(graph[1]['@type']).toBe('BreadcrumbList');
  });
});
