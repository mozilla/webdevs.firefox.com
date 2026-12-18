import type { ImageMetadata } from 'astro';

import type { InlineMarkdown } from './blog/_inline-markdown.ts';

/**
 * The site's stream of dated things: blog posts and shipped Firefox releases,
 * merged newest first. Latest Posts and `/rss.xml` both list it, so a
 * release appears in both or neither. The blog index lists posts alone.
 *
 * Pure, so it can be tested without Astro's content layer.
 */

/** One row of the stream, which a specimen's fixture can also supply. */
export interface StreamItem {
  title: string;
  /** Site-relative, e.g. `/blog/2026/slug/`. */
  href: string;
  date: Temporal.PlainDate;
  /** A post's summary. Release notes have none. */
  summary?: InlineMarkdown | undefined;
  /** What the index shows beside the title. */
  thumbnail?: ImageMetadata | undefined;
}

export interface StreamRelease extends StreamItem {
  hasShipped: boolean;
  /** Set for a release's sub-page, which isn't an item of its own. */
  subPage: string | undefined;
}

/**
 * A scheduled release is left out until it ships, so it joins on the first
 * daily deploy after its date — the same deploy that moves its channel label.
 * A release's sub-pages are part of it rather than items of their own.
 */
export function stream(
  posts: StreamItem[],
  releases: StreamRelease[],
): StreamItem[] {
  const shipped = releases
    .filter(({ hasShipped, subPage }) => hasShipped && subPage === undefined)
    .map(({ title, href, date, summary, thumbnail }) => ({
      title,
      href,
      date,
      summary,
      thumbnail,
    }));
  return [...posts, ...shipped].toSorted((a, b) =>
    Temporal.PlainDate.compare(b.date, a.date),
  );
}
