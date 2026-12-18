import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

import { withHeroImage } from '~/components/ArticleHero/hero-image';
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
  schema: ({ image }) =>
    withHeroImage(image, {
      title: z.string().optional(),
      shortTitle: z.string().optional(),
      version: z.string().optional(),
    }),
});

/**
 * MDN's experimental features page, rendered at `/experiments/`. One entry,
 * `index`, imported by `pnpm run import:experimental-features`.
 *
 * A collection rather than a plain MDX import for the typed `title`, and so
 * the page renders through `render()` the same way a release note does.
 */
const experiments = defineCollection({
  loader: glob({ pattern: 'index.mdx', base: './src/content/experiments' }),
  schema: ({ image }) => withHeroImage(image, { title: z.string() }),
});

/**
 * Blog authors, one YAML file each in `src/content/authors/`, named for the id
 * a post's `author` names. Avatars are in `avatars/` beside them.
 *
 * Files starting with `_` are left out, so `_template.yaml` can document the
 * fields without becoming an author. The id is the file name verbatim, for the
 * same reason as `releaseNotes`'.
 *
 * The exclusion is a negated pattern rather than `[!_]*.yaml`: the initial
 * load accepts that bracket form, but the dev server's file watcher matches
 * changed files with picomatch, which doesn't, so edits were never reloaded.
 * https://github.com/withastro/astro/issues/19115
 */
const authors = defineCollection({
  loader: glob({
    pattern: ['*.yaml', '!_*.yaml'],
    base: './src/content/authors',
    generateId: ({ entry }) => entry.replace(/\.yaml$/, ''),
  }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      /** One short paragraph, plain text. */
      bio: z.string(),
      /**
       * Link text to URL, such as `Website` or `Mastodon`, shown in the
       * author block in the order written.
       */
      links: z.record(z.string(), z.url()).optional(),
      avatar: image(),
    }),
});

/**
 * Blog posts, at `src/content/blog/<year>/<slug>/index.mdx` and rendered at
 * `/blog/[year]/[slug]/`.
 *
 * The URL's year comes from `date`, and `_posts.ts` fails the build if the
 * folder's year disagrees with it. The id is the `<year>/<slug>` path
 * verbatim, for the same reason as `releaseNotes`'.
 */
const blog = defineCollection({
  loader: glob({
    pattern: '*/*/index.mdx',
    base: './src/content/blog',
    generateId: ({ entry }) => entry.replace(/\/index\.mdx$/, ''),
  }),
  schema: ({ image }) =>
    withHeroImage(image, {
      title: z.string(),
      /*
       * YAML reads a bare `2026-06-29` as a Date at UTC midnight, which
       * `_posts.ts` turns back into a plain date. A quoted date is a string,
       * and is rejected so that every post writes it the same way.
       */
      date: z.date({ error: 'Write `date` unquoted, as YYYY-MM-DD' }),
      /** The index row's second line, and the page's meta description. */
      summary: z.string(),
      author: reference('authors'),
      /**
       * Shown on the index, falling back to `heroImage`. Decorative beside
       * the title, so it has no alt text of its own.
       */
      thumbnail: image().optional(),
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

export const collections = {
  releaseNotes,
  experiments,
  authors,
  blog,
  specimens,
};
