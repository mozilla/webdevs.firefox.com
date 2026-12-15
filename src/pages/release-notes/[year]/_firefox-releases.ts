import bcd from '~/data/bcd-firefox.json';

import { channelsAt, type Channel } from './_channels';

/**
 * Firefox's release dates and channels, read from BCD as of the build.
 *
 * `data/bcd-firefox.json` is fetched at the start of each build by
 * `lib/bcd.ts`, so the dates are BCD's current ones and the channels are
 * correct as of the build — which, deployed daily, is fresh enough.
 */

interface BcdRelease {
  release_date?: string;
}

const { releases } = bcd.browsers.firefox as {
  releases: Record<string, BcdRelease>;
};

/** Every numbered release, shipped or planned. */
const releaseDates = new Map(
  Object.entries(releases).flatMap(([version, { release_date: date }]) =>
    date && /^\d+(\.\d+)?$/.test(version)
      ? [[version, Temporal.PlainDate.from(date)]]
      : [],
  ),
);

/*
 * BCD's dates have no time zone, so one has to be picked for "today". UTC is
 * the zone a build server is likeliest to be in anyway, and it keeps the
 * result independent of where the build ran.
 */
export const today = Temporal.Now.plainDateISO('UTC');

const channels = channelsAt(releaseDates, today);

export function releaseDateOf(version: string): Temporal.PlainDate {
  const date = releaseDates.get(version);
  if (!date) {
    // A note's URL is built from its year, so there is nothing to fall
    // back on.
    throw new Error(`no release_date in BCD for Firefox ${version}`);
  }
  return date;
}

/**
 * Whether the version's release date has been reached, by the same "today"
 * as the channels — so a version shows as shipped exactly when it shows as
 * Release.
 */
export function hasShipped(version: string): boolean {
  return Temporal.PlainDate.compare(releaseDateOf(version), today) <= 0;
}

/** `undefined` for a version that is no longer on any channel. */
export function channelOf(version: string): Channel | undefined {
  return channels.get(version);
}
