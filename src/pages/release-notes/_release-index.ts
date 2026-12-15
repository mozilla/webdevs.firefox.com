import { getCollection } from 'astro:content';

import { releaseNote, type ReleaseNote } from './[year]/_release-note';
import type { Channel } from './[year]/_channels';

/**
 * What the release notes index shows, at `/release-notes/` and at
 * `/release-notes/[year]/`.
 *
 * The versions on a channel are the cards at the top of the newest year's
 * page. The by-year lists hold every shipped release, the one on the Release
 * card included, so a year's list is never empty: the year's first release
 * would otherwise be on a card alone. Planned versions are only on a card.
 *
 * A year gets a page once a release has shipped in it, not when the
 * calendar reaches it or a Nightly is scheduled in it. So `/release-notes/`
 * mirrors the newest year with a release, and the cards appear there.
 */
export interface ReleaseIndex {
  /** Every year with a page, newest first. */
  years: number[];
  /** The versions on a channel, in the design's order: Nightly first. */
  cards: (ReleaseNote & { channel: Channel })[];
  /** Each year's shipped releases, newest first. Never empty. */
  releasesByYear: Map<number, ReleaseNote[]>;
}

const CARD_ORDER: readonly Channel[] = ['Nightly', 'Beta', 'Release'];

export async function releaseIndex(): Promise<ReleaseIndex> {
  // Sub-pages belong to their release's page, not to the index.
  const entries = await getCollection('releaseNotes');
  const notes = entries
    .map((entry) => releaseNote(entry))
    .filter(({ subPage }) => subPage === undefined)
    // Newest first. Versions are numbers, old ones included: `Number('3.5')`
    // sorts between 3 and 3.6.
    .toSorted((a, b) => Number(b.version) - Number(a.version));

  const cards = notes
    .filter(
      (note): note is ReleaseNote & { channel: Channel } =>
        note.channel !== undefined,
    )
    .toSorted(
      (a, b) => CARD_ORDER.indexOf(a.channel) - CARD_ORDER.indexOf(b.channel),
    );

  const shipped = notes.filter((note) => note.hasShipped);
  const releasesByYear = Map.groupBy(shipped, ({ year }) => year);
  const years = releasesByYear.keys().toArray();

  return { years, cards, releasesByYear };
}
