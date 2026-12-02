/**
 * Which Firefox channel each version is on, worked out from release dates.
 *
 * The train is fixed: the newest version whose release date has passed is
 * Release, the next one is Beta and the one after that is Nightly. BCD has
 * dates for planned versions as well as shipped ones, so its release dates
 * are all this needs — see `_firefox-releases.ts`.
 *
 * Older versions get no channel. ESR is deliberately left out — it can't be
 * derived from dates, and BCD's own `esr` status covers only one of the
 * supported ESR lines.
 *
 * The answer is only as fresh as the build, which is fine because the site
 * is deployed at least daily. BCD gives a date, not a time, and a release
 * goes out during the day, so a build on release day can show the new
 * version as Release a few hours before it ships.
 */

/** In train order: the current release, then the two versions behind it. */
const CHANNELS = ['Release', 'Beta', 'Nightly'] as const;

export type Channel = (typeof CHANNELS)[number];

/** Map each current version to its channel, as of `today`. */
export function channelsAt(
  releaseDates: ReadonlyMap<string, Temporal.PlainDate>,
  today: Temporal.PlainDate,
): Map<string, Channel> {
  // Sorted by date rather than by version number, so `1.5` and `15` need no
  // special handling.
  const byDate = [...releaseDates].toSorted(([, a], [, b]) =>
    Temporal.PlainDate.compare(a, b),
  );
  const current = byDate.findLastIndex(
    ([, date]) => Temporal.PlainDate.compare(date, today) <= 0,
  );

  const channels = new Map<string, Channel>();
  if (current === -1) return channels;

  for (const [offset, channel] of CHANNELS.entries()) {
    const entry = byDate[current + offset];
    if (entry) channels.set(entry[0], channel);
  }
  return channels;
}
