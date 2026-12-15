// The facts about this site in one place, so moving the site or renaming it is an edit here
// and nothing else.

/** What the site calls itself: the wordmark, the end of every `<title>`, the share card's site. */
export const SITE_NAME = 'ADI Blog';

/** Front-page and feed description. */
export const SITE_DESCRIPTION =
  'Engineering notes, releases, and guides from the team building ADI.';

/**
 * Where the site is served. Canonical links, the sitemap, the RSS feed and share images are
 * built from it. `SITE_URL` in the environment wins for preview deploys.
 */
export const SITE_URL = (process.env.SITE_URL ?? 'https://blog.withadi.dev').replace(/\/+$/, '');

/** Default author when an article omits `author` in its frontmatter. */
export const DEFAULT_AUTHOR = 'ADI';

/** Sibling ADI surfaces for the header and footer. */
export const HOME_URL = 'https://withadi.dev';
export const STORE_URL = 'https://store.withadi.dev';
export const DOCS_URL = 'https://docs.withadi.dev';
export const PRICING_URL = 'https://withadi.dev/pricing/';
export const DOWNLOAD_URL = 'https://withadi.dev/#download';
export const GITHUB_URL = 'https://github.com/adi-family/mono';
