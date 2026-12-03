import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

import { isEnabled } from '~/pages/_test/_test-pages';

/**
 * Firefox release notes
 */
const releaseNotes = defineCollection({
  loader: glob({
    pattern: '**/index.mdx',
    base: './src/content/release-notes',
    /*
     * The directory path, verbatim. Astro's default runs every path segment
     * through `github-slugger`, which drops the dot from a version: `1.5`
     * becomes `15`, collides with Firefox 15, and one of the two entries
     * silently replaces the other — no error, just a missing page at a URL
     * that is wrong anyway. The ids here are already the URL segments we
     * want, so there is nothing to slugify.
     */
    generateId: ({ entry }) => entry.replace(/\/index\.mdx$/, ''),
  }),
  schema: z.object({
    title: z.string().optional(),
    shortTitle: z.string().optional(),
    version: z.string().optional(),
  }),
});

/**
 * The prose specimens, rendered at `/test/prose/<id>/`.
 *
 * Gated like the test pages that render them. A collection is synced and
 * compiled in every build whether or not a page uses it, so ungated, a
 * production build would compile every specimen for nothing — and a broken
 * one, or one missing its `description`, would fail the deploy. With test
 * pages off it has no entries, and the routes over it have no paths.
 */
const specimens = defineCollection({
  loader: isEnabled()
    ? glob({ pattern: '*.mdx', base: './src/pages/_test/prose' })
    : () => [],
  schema: z.object({ title: z.string(), description: z.string() }),
});

export const collections = { releaseNotes, specimens };
