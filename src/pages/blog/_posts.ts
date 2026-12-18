import type { ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';

import { releaseNote } from '~/pages/release-notes/[year]/_release-note';
import { stream, type StreamItem } from '~/pages/_stream';
import { inlineMarkdown, type InlineMarkdown } from './_inline-markdown';

/** Posts per index page. The design shows 16 ("1-16 of …"); 20 is rounder. */
export const PAGE_SIZE = 20;

export interface Post extends StreamItem {
  summary: InlineMarkdown;
  /** What the index shows beside the title: `thumbnail`, else `heroImage`. */
  thumbnail: ImageMetadata | undefined;
  entry: CollectionEntry<'blog'>;
  slug: string;
  year: number;
}

/**
 * YAML reads a bare date as a `Date` at UTC midnight, so the UTC calendar
 * date is the one that was written.
 */
function plainDate(date: Date): Temporal.PlainDate {
  return Temporal.PlainDate.from(date.toISOString().slice(0, 10));
}

export function post(entry: CollectionEntry<'blog'>): Post {
  const { title, heroImage } = entry.data;
  const { thumbnail = heroImage } = entry.data;
  const date = plainDate(entry.data.date);
  // The id is `<year>/<slug>`. The URL's year comes from `date`, and the
  // folder has to agree with it, so the folders stay a reliable index.
  const [folderYear = '', slug = ''] = entry.id.split('/', 2);
  if (folderYear !== String(date.year)) {
    throw new Error(
      `src/content/blog/${entry.id}/index.mdx is dated ${date.toString()}, so it belongs in src/content/blog/${date.year}/${slug}/`,
    );
  }
  return {
    entry,
    slug,
    title,
    summary: inlineMarkdown(entry.data.summary),
    date,
    year: date.year,
    href: `/blog/${date.year}/${slug}/`,
    thumbnail,
  };
}

/**
 * Every post, newest first. Astro caches `getCollection` within a build, so
 * calling this from every page costs one sort each.
 */
export async function allPosts(): Promise<Post[]> {
  const entries = await getCollection('blog');
  return entries
    .map((entry) => post(entry))
    .toSorted(
      (a, b) =>
        Temporal.PlainDate.compare(b.date, a.date) ||
        a.slug.localeCompare(b.slug),
    );
}

/**
 * The blog index's rows and Latest Posts': every post and every shipped
 * Firefox release, newest first — the same stream `/rss.xml` carries.
 */
export async function allEntries(): Promise<StreamItem[]> {
  const posts = await allPosts();
  const notes = await getCollection('releaseNotes');
  const releases = notes.map((entry) => {
    const { title, href, releaseDate, hasShipped, subPage } =
      releaseNote(entry);
    return {
      title,
      href,
      date: releaseDate,
      hasShipped,
      subPage,
    };
  });
  return stream(posts, releases);
}

export { pageHref } from './_page-href';

export interface IndexPage<T extends StreamItem = StreamItem> {
  posts: T[];
  /** 1-based. */
  page: number;
  pageCount: number;
  /** 1-based positions of the first and last post shown, and the total. */
  first: number;
  last: number;
  total: number;
}

/** Splits the posts into index pages. There is always at least one. */
export function paginate<T extends StreamItem>(posts: T[]): IndexPage<T>[] {
  const pageCount = Math.max(1, Math.ceil(posts.length / PAGE_SIZE));
  return Array.from({ length: pageCount }, (_, i) => {
    const slice = posts.slice(i * PAGE_SIZE, (i + 1) * PAGE_SIZE);
    return {
      posts: slice,
      page: i + 1,
      pageCount,
      first: slice.length > 0 ? i * PAGE_SIZE + 1 : 0,
      last: i * PAGE_SIZE + slice.length,
      total: posts.length,
    };
  });
}

/** The design writes dates day first: "29 June 2026". */
export const formatDate = (date: Temporal.PlainDate): string =>
  date.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
