import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';

import { allEntries } from './blog/_posts';
import { feedItems } from './_feed-items';

/**
 * The site's one feed: blog posts and shipped Firefox release notes. The
 * footer's "RSS" link points here, and `Head` advertises it on every page.
 *
 * Items are links with a short description rather than full content. Full
 * content would need every MDX entry rendered through the container API,
 * absolute URLs for every image and link, and the code blocks' width variants
 * would all show in a reader.
 */
export const GET: APIRoute = async ({ site }) => {
  // Unreachable: `site` is set in astro.config.ts.
  if (site === undefined) throw new Error('no site URL configured');

  const entries = await allEntries();

  return rss({
    title: 'Firefox for Web Developers',
    description:
      'Articles and Firefox release notes for web developers, from the Firefox team.',
    site,
    items: feedItems(entries, site),
  });
};
