# ADI Blog

The ADI Blog (`blog.withadi.dev`): a static Astro site built directly from Markdown and MDX
articles in this repository into plain directories of `index.html`.

Nothing runs per request. The output of a build is a static `dist/` directory served by
Cloudflare Workers static assets (or any static host).

## Commands

| command | what it does |
| --- | --- |
| `bun install` | install dependencies |
| `bun run dev` | serve on `127.0.0.1:4332` (`PORT` to change; shows `draft: true` articles with a Draft badge) |
| `bun run build` | build static `dist/` (excludes drafts) |
| `bun run preview` | serve `dist/` as built |
| `bun run check` | Astro + TypeScript type-check and frontmatter validation |
| `bun test` | unit tests for article rules, HTML finishing, and structured data |
| `bun run deploy` | `wrangler deploy` — upload `dist/` to Cloudflare Workers static assets |

Environment:

| variable | default | for |
| --- | --- | --- |
| `SITE_URL` | `https://blog.withadi.dev` | canonical links, sitemap, RSS feed, `llms.txt`, and share images |

## Writing an article

Place Markdown or MDX files in `src/content/articles/`:

```
src/content/articles/<slug>.md     → https://blog.withadi.dev/<slug>/
src/content/articles/<slug>.mdx    → same URL, with <Callout> and <Figure> available without imports
public/media/<slug>/<file>.webp    → /media/<slug>/<file>.webp
```

Rules enforced at build time (`src/content.config.ts` and `src/blog/rules.ts`):

- **File name is the URL**: lower-case words joined by hyphens (`my-first-article.md`). Never create both `.md` and `.mdx` for the same slug.
- **Required frontmatter**: `title` (≤ 110 chars), `description` (40–200 chars), `date` (`YYYY-MM-DD`), `draft` (`true` or `false`, no default).
- **Optional frontmatter**: `updated` (`YYYY-MM-DD`, ≥ `date`), `tags` (lower-case-hyphenated), `author`, `image` + `imageAlt` (always together; `image` starts with `/`).
- **Images**: put files under `public/media/<slug>/` and reference them by absolute path (`/media/<slug>/diagram.webp`). Relative image paths fail the build.

Example frontmatter:

```yaml
---
title: How ADI runs local agents
description: A walkthrough of how ADI supervises local services, routes *.adi domains, and keeps agent runs durable.
date: 2026-12-15
tags: [architecture, hive]
draft: true
author: Igor
image: /media/how-adi-runs-local-agents/cover.webp
imageAlt: Diagram of ADI's local front door and Hive services.
---
```

In `.mdx` files, `<Callout>` and `<Figure>` are injected automatically with no import statement:

```mdx
<Callout>
One instance carries unlimited users and machines.
</Callout>

<Callout kind="warning" title="Before you upgrade">
Back up your state store first.
</Callout>

<Figure src="/media/my-slug/diagram.webp" width={1600} height={900} alt="What the picture shows.">
  Optional caption with *emphasis* and [links](https://withadi.dev/).
</Figure>
```

## Routes generated

- `/` — article index, topic chips, and client-side instant search (`?q=`)
- `/<slug>/` — article page with table of contents (when ≥ 3 headings), structured data (`BlogPosting` + `BreadcrumbList`), and related articles
- `/tag/<tag>/` — topic archive for every tag used by a published article
- `/rss.xml` — RSS 2.0 feed
- `/llms.txt` — machine-readable article index
- `/sitemap.xml`, `/robots.txt`, `/404.html`

## Deploying

`wrangler.jsonc` targets Cloudflare Workers static assets (`adi-blog`) with the custom domain
`blog.withadi.dev`.

1. Add repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
2. Push to `main`. `.github/workflows/publish.yml` runs tests, type-check, build, and `wrangler deploy`.

## Design

`src/styles/tokens.css` is generated from `~/adi-family/design/tokens.css` via `scripts/tokens.sh`.
Never edit `tokens.css` directly; re-run `scripts/tokens.sh` when the palette changes.
