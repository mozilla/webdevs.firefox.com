import type { StreamItem } from './_stream';

/**
 * The items in `/rss.xml`, from the head of the stream.
 *
 * Pure, and separate from the endpoint, so it can be tested without Astro's
 * content layer.
 */

/** How many items the feed carries. */
export const FEED_LENGTH = 30;

export interface FeedItem {
  title: string;
  link: string;
  pubDate: Date;
  description: string;
}

/**
 * At one release every two weeks, 30 releases alone would span over a year,
 * and readers only poll the head of a feed. Uncapped, the release notes back to
 * 1.5 would put well over a hundred items in every fetch.
 *
 * A release note has no summary, so its description is its title. Some
 * readers show the description in their list view, so it's always set.
 */
export function feedItems(items: StreamItem[], site: URL): FeedItem[] {
  return items.slice(0, FEED_LENGTH).map(({ title, href, date, summary }) => ({
    title,
    link: new URL(href, site).href,
    // Midnight UTC, so a reader shows the date the page does.
    pubDate: new Date(Date.UTC(date.year, date.month - 1, date.day)),
    description: summary?.text ?? title,
  }));
}
