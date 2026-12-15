// Single place that reads the `articles` collection and decides what ships where.
//
// Drafts (`draft: true`) appear in `bun run dev` with a Draft badge so an author can preview
// them, and are excluded from production builds (no page, no tag entry, no sitemap, no RSS,
// no llms.txt).
import { existsSync } from 'node:fs';
import { getCollection, render, type CollectionEntry } from 'astro:content';
import { finishHtml, readingTimeMinutes, relativeImages, validateSlug } from './rules';

const SHOW_DRAFTS = import.meta.env.DEV;

export interface Heading {
  depth: number;
  slug: string;
  text: string;
}

export interface Article {
  slug: string;
  url: string;
  data: CollectionEntry<'articles'>['data'];
  draft: boolean;
  /** Rendered HTML for `.md` articles. Empty for `.mdx`, which renders via `Content`. */
  html: string;
  /** Component for `.mdx` articles, rendered inside `PostBody.astro`. */
  Content?: Awaited<ReturnType<typeof render>>['Content'];
  headings: Heading[];
  readingMinutes: number;
  file: string;
}

export interface TagHub {
  slug: string;
  count: number;
  articles: Article[];
}

let cache: Promise<Article[]> | undefined;

async function all(): Promise<Article[]> {
  if (cache && !import.meta.env.DEV) return cache;
  cache = load();
  return cache;
}

async function load(): Promise<Article[]> {
  const entries = await getCollection('articles');
  const list: Article[] = [];

  for (const entry of entries) {
    const file = entry.filePath ?? `src/content/articles/${entry.id}.md`;
    const name = file.split('/').pop() ?? entry.id;
    const mdx = name.endsWith('.mdx');
    const slug = name.replace(/\.mdx?$/, '');

    validateSlug(slug, file);

    // Prevent x.md and x.mdx from colliding on the same URL.
    const other = file.replace(/\.mdx?$/, mdx ? '.md' : '.mdx');
    if (existsSync(other)) {
      throw new Error(`${file}: ${other} maps to the same URL; keep only one of .md or .mdx.`);
    }

    const rendered = entry.rendered;
    const relImgs = mdx
      ? relativeImages(entry.body ?? '')
      : ((rendered?.metadata?.imagePaths as string[] | undefined) ?? []);
    if (relImgs.length > 0) {
      throw new Error(
        `${file}: images must be files under public/media/${slug}/ referenced by absolute path (/media/${slug}/figure.webp), not ${relImgs.join(', ')}.`,
      );
    }

    let html = '';
    let Content: Article['Content'];
    let headings: Heading[] = [];

    if (mdx) {
      const out = await render(entry);
      Content = out.Content;
      headings = out.headings;
    } else if (rendered?.html) {
      html = finishHtml(rendered.html);
      headings = (rendered.metadata?.headings as Heading[] | undefined) ?? [];
    } else {
      const out = await render(entry);
      Content = out.Content;
      headings = out.headings;
    }

    list.push({
      slug,
      url: `/${slug}/`,
      data: entry.data,
      draft: entry.data.draft,
      html,
      Content,
      headings,
      readingMinutes: readingTimeMinutes(entry.body ?? ''),
      file,
    });
  }

  // Newest first, with deterministic slug tie-breaker so unchanged content builds byte-identical HTML.
  list.sort((a, b) => {
    const diff = b.data.date.getTime() - a.data.date.getTime();
    return diff !== 0 ? diff : a.slug.localeCompare(b.slug);
  });

  return list;
}

/** Articles visible in the current mode (includes drafts in dev, published-only in production). */
export async function articles(): Promise<Article[]> {
  const list = await all();
  return SHOW_DRAFTS ? list : list.filter((a) => !a.draft);
}

/** Published articles only, regardless of dev/prod. */
export async function published(): Promise<Article[]> {
  const list = await all();
  return list.filter((a) => !a.draft);
}

export async function tags(): Promise<TagHub[]> {
  const list = await articles();
  const map = new Map<string, Article[]>();
  for (const article of list) {
    for (const tag of article.data.tags) {
      const bucket = map.get(tag) ?? [];
      bucket.push(article);
      map.set(tag, bucket);
    }
  }
  return [...map.entries()]
    .map(([slug, items]) => ({ slug, count: items.length, articles: items }))
    .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}

export async function relatedArticles(current: Article, limit = 3): Promise<Article[]> {
  const list = (await articles()).filter((a) => a.slug !== current.slug);
  const currentTags = new Set(current.data.tags);
  return list
    .map((candidate) => {
      const shared = candidate.data.tags.filter((t) => currentTags.has(t)).length;
      return { candidate, shared };
    })
    .sort((a, b) => {
      if (b.shared !== a.shared) return b.shared - a.shared;
      const diff = b.candidate.data.date.getTime() - a.candidate.data.date.getTime();
      return diff !== 0 ? diff : a.candidate.slug.localeCompare(b.candidate.slug);
    })
    .slice(0, limit)
    .map((x) => x.candidate);
}
