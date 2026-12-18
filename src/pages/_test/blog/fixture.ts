import type { CollectionEntry } from 'astro:content';

import { paginate } from '~/pages/blog/_posts';
import { inlineMarkdown } from '~/pages/blog/_inline-markdown';
import type { StreamItem } from '~/pages/_stream';
import fox from './fox.jpg';
import code from './code.png';
import goldilocks from './goldilocks.png';
import avatar from './avatar.avif';

/**
 * Fixed data for the blog specimens, so their screenshots hold still as
 * posts are added — the real index and every post's Latest Posts change with
 * each one.
 *
 * Titles and lengths are chosen to cover a one-line and a two-line title,
 * rows with and without a thumbnail, a release row in Latest Posts, and a
 * second index page.
 */

const TITLES: [string, string, string, typeof fox | undefined][] = [
  [
    'Controlling when CSS custom property values are computed',
    'The default might not be what you expect, and it has a big impact on your `var()` styles.',
    '2026-08-26',
    code,
  ],
  [
    'The Goldilocks customizable select height',
    "The 'ideal' sizing is more complicated than you think…",
    '2026-06-29',
    goldilocks,
  ],
  [
    'Making XML human-readable without XSLT',
    'JavaScript is right there.',
    '2025-09-02',
    undefined,
  ],
  [
    'The present and potential future of progressive image rendering',
    'Exploring progressive image rendering across JPEG, PNG, WebP, AVIF, and JPEG XL.',
    '2025-10-15',
    fox,
  ],
  [
    'Fetch streams are great, but not for measuring upload/download progress',
    "They're inaccurate, and there are better ways.",
    '2025-09-15',
    undefined,
  ],
];

/** Releases, which Latest Posts interleaves with posts. */
const RELEASES: [number, string][] = [
  [152, '2026-07-21'],
  [146, '2025-12-09'],
];

/** 25 posts: the five above, repeated with dates a year apart. */
const blogPosts: StreamItem[] = [0, 1, 2, 3, 4]
  .flatMap((yearsBack) =>
    TITLES.map(([title, summary, date, thumbnail]) => ({
      title,
      summary: inlineMarkdown(summary),
      date: Temporal.PlainDate.from(date).subtract({ years: yearsBack }),
      href: '#',
      thumbnail,
    })),
  )
  .toSorted((a, b) => Temporal.PlainDate.compare(b.date, a.date));

/** Posts and releases, as Latest Posts lists them. One release is recent
 * enough to be among the five it shows. */
export const posts: StreamItem[] = [
  ...blogPosts,
  ...RELEASES.map(([version, date]) => ({
    title: `Firefox ${version} release notes for developers`,
    date: Temporal.PlainDate.from(date),
    href: '#',
  })),
].toSorted((a, b) => Temporal.PlainDate.compare(b.date, a.date));

/**
 * Two pages of index: a full one and a part-filled one. The index lists
 * posts alone.
 */
export const indexPages = paginate(blogPosts);

export const author: CollectionEntry<'authors'>['data'] = {
  name: 'Name Lastname',
  bio: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc vulputate libero et velit interdum, ac aliquet odio mattis. Class aptent taciti sociosqu ad litora torquent per conubia nostras.',
  links: {
    Website: 'https://example.com/',
    Mastodon: 'https://mastodon.social/@example',
  },
  avatar,
};

export const heroImage = {
  image: fox,
  imageAlt: 'A red fox, partly pixelated',
};
