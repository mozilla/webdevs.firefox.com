import type { CollectionEntry } from 'astro:content';

import { channelOf, hasShipped, releaseDateOf } from './_firefox-releases';
import type { Channel } from './_channels';

export interface ReleaseNote {
  version: string;
  /** The sub-page segment, or `undefined` for the release's own page. */
  subPage: string | undefined;
  title: string;
  shortTitle: string;
  releaseDate: Temporal.PlainDate;
  /** `false` for a release that is scheduled but hasn't shipped yet. */
  hasShipped: boolean;
  /** `undefined` for a version that is no longer on any channel. */
  channel: Channel | undefined;
  year: string;
  href: string;
}

export function releaseNote(
  entry: CollectionEntry<'releaseNotes'>,
): ReleaseNote {
  // The id is the directory path: `3` for a release, `3/updating_extensions`
  // for one of its sub-pages.
  const [idVersion = '', subPage] = entry.id.split('/', 2);
  const version = entry.data.version ?? idVersion;
  // A sub-page belongs to its parent's release, so it shares the date.
  const releaseDate = releaseDateOf(version);
  const year = String(releaseDate.year);

  // A sub-page's title is carried across from MDN, because it is prose that
  // the version number can't reconstruct; a release page's is derived.
  return {
    version,
    subPage,
    title:
      entry.data.title ?? `Firefox ${version} release notes for developers`,
    shortTitle: entry.data.shortTitle ?? `Firefox ${version}`,
    releaseDate,
    hasShipped: hasShipped(version),
    channel: channelOf(version),
    year,
    href: `/release-notes/${year}/${version}/${subPage ? `${subPage}/` : ''}`,
  };
}
