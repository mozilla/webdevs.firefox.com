import type { ReleaseIndex } from '~/pages/release-notes/_release-index';
import type { ReleaseNote } from '~/pages/release-notes/[year]/_release-note';
import type { Channel } from '~/pages/release-notes/[year]/_channels';

/**
 * Fixed data for the release index specimen, so the page does not change
 * whenever a Firefox version ships, a note is imported, or the calendar
 * moves the channels along — all of which change the real index daily.
 *
 * The years run 2005 to 2026 without 2007, as the real ones do, so the year
 * picker is drawn at its real size. Only the years a state shows have
 * releases.
 */

function note(
  version: string,
  date: string,
  {
    channel,
    hasShipped = true,
  }: { channel?: Channel; hasShipped?: boolean } = {},
): ReleaseNote {
  const releaseDate = Temporal.PlainDate.from(date);
  return {
    version,
    subPage: undefined,
    title: `Firefox ${version} release notes for developers`,
    shortTitle: `Firefox ${version}`,
    releaseDate,
    hasShipped,
    channel,
    year: releaseDate.year,
    href: '#',
  };
}

const PAST_YEARS = Array.from(
  { length: 2026 - 2005 + 1 },
  (_, i) => 2026 - i,
).filter((year) => year !== 2007);

function index(years: number[], releases: ReleaseNote[]): ReleaseIndex {
  const cards = [
    note('150', '2027-02-23', { channel: 'Nightly', hasShipped: false }),
    note('149', '2027-01-26', { channel: 'Beta', hasShipped: false }),
    note('148', '2026-12-08', { channel: 'Release' }),
  ] as ReleaseIndex['cards'];

  const releasesByYear = new Map(
    years.map((year) => [
      year,
      releases.filter((release) => release.year === year),
    ]),
  );
  return { years, cards, releasesByYear };
}

/**
 * A year part-way through: the cards above a full list, which repeats the
 * Release card's version as the real one does.
 */
export const midYear = index(PAST_YEARS, [
  note('148', '2026-12-08'),
  note('147', '2026-11-10'),
  note('146', '2026-10-13'),
  // The longest month name, to check the date column's width.
  note('145', '2026-09-15'),
  note('144', '2026-08-18'),
  note('143', '2026-07-21'),
  note('142', '2026-06-23'),
  note('141', '2026-05-26'),
  note('140', '2026-04-28'),
  note('139', '2026-02-24'),
  note('138', '2026-01-13'),
  // The oldest page, where the dotted version and its date are the only row.
  note('1.5', '2005-11-29'),
]);
