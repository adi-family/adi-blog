// Articles: src/content/articles/<slug>.md or .mdx, validated here.
//
// A frontmatter this schema rejects fails `bun run check` and `bun run build`, naming the file
// and field. That is the point: a bad date or missing description fails the build instead of
// shipping broken.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { SLUG } from './blog/rules';

const articles = defineCollection({
  loader: glob({ base: './src/content/articles', pattern: '*.{md,mdx}' }),
  schema: z
    .object({
      title: z.string().trim().min(1).max(110),
      // Used as the meta description, the lede under the title, the RSS summary, and the llms.txt line.
      description: z.string().trim().min(40).max(200),
      date: z.coerce.date(),
      updated: z.coerce.date().optional(),
      tags: z
        .array(z.string().regex(SLUG, 'tags must be lower-case-hyphenated, e.g. "control-plane"'))
        .default([]),
      // Required with no default: an article that forgets `draft` fails the build rather than publishing by accident.
      draft: z.boolean(),
      author: z.string().trim().min(1).optional(),
      // Optional cover/share image under public/, e.g. /media/<slug>/cover.webp (1200x630).
      image: z.string().startsWith('/').optional(),
      imageAlt: z.string().trim().min(1).optional(),
    })
    .strict()
    .refine((d) => !d.updated || d.updated >= d.date, {
      message: '`updated` must not be earlier than `date`',
      path: ['updated'],
    })
    .refine((d) => !d.image === !d.imageAlt, {
      message: '`image` and `imageAlt` must be set together',
      path: ['imageAlt'],
    }),
});

export const collections = { articles };
