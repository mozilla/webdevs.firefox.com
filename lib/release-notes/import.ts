import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { convertBody } from '../mdn-content/convert.ts';
import { CACHE_DIR, fetchContent } from '../mdn-content/fetch.ts';
import { Mdn } from '../mdn-content/mdn.ts';
import { parseFrontmatter } from '../mdn-content/parse.ts';
import { writePage } from '../mdn-content/write.ts';
import { releasesFrom } from './release-dates.ts';

/**
 * Imports Firefox's developer release notes from `mdn/content` as MDX.
 *
 * Run with `pnpm run import:release-notes`. Re-runnable: it deletes and
 * rewrites the whole output directory, so pages removed upstream don't linger
 * and the human check is the git diff. A release's sub-pages come with it —
 * 32 of them, all in 1.5 to 10, all one level down. Every run re-fetches `mdn/content`;
 * pass `--use-cache` to reuse the checkout and the BCD data in `data/`,
 * which is worth having while iterating on the conversion itself.
 *
 * The commit the content came from is deliberately *not* recorded in the
 * output. Writing it into every file would make every run touch every note
 * whether or not its content changed, burying the real diff — which is the
 * only check on this — under 99 no-op edits. The run prints the sha instead.
 *
 * Deliberately noisy on anything it doesn't recognize. An unknown macro or
 * alert type aborts the run naming the file and line, rather than passing the
 * syntax through to produce a page that renders `{{SomeMacro}}` as text.
 */

/**
 * Every release MDN has a page for, back to Firefox 1.5 (2005).
 *
 * The floor is kept as a constant rather than dropped, because BCD lists
 * releases MDN has no page for — Firefox 1 among them — and the run reports
 * those by name. `1.5`, `3.5` and `3.6` are releases too, so the version
 * filter in `release-dates.ts` takes a dotted number, and the content
 * collection has to be told not to slugify the dot away.
 */
const MIN_VERSION = 1;

const OUTPUT_DIR = 'src/content/release-notes';

/** A release directory's sub-page names, each holding an `index.md`. */
function subPagesOf(versionDirectory: string): string[] {
  return readdirSync(versionDirectory, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        existsSync(path.join(versionDirectory, entry.name, 'index.md')),
    )
    .map((entry) => entry.name)
    .toSorted((a, b) => a.localeCompare(b));
}

async function main(): Promise<void> {
  const shouldUseCache = process.argv.includes('--use-cache');
  const releases = await releasesFrom(MIN_VERSION, shouldUseCache);
  const years = new Map(releases.map((r) => [r.version, r.year]));

  console.log(
    `Fetching mdn/content${shouldUseCache ? ' (cached)' : ''}, ${releases.length} versions in scope…`,
  );
  const checkout = fetchContent(CACHE_DIR, shouldUseCache);
  const mdn = new Mdn(checkout.root);
  const sourceDirectory = path.join(checkout.root, 'mozilla/firefox/releases');

  // Rewritten from scratch each run, so upstream deletions propagate.
  rmSync(OUTPUT_DIR, { recursive: true, force: true });
  mkdirSync(OUTPUT_DIR, { recursive: true });

  let written = 0;
  const skipped: string[] = [];

  for (const release of releases) {
    const versionDirectory = path.join(sourceDirectory, release.version);
    const source = path.join(versionDirectory, 'index.md');
    if (!existsSync(source)) {
      skipped.push(release.version);
      continue;
    }

    // The release's own page, then its sub-pages. A sub-page is always one
    // level down and always `index.md`, across all 32 of them.
    const pages = [undefined, ...subPagesOf(versionDirectory)];

    for (const subPage of pages) {
      const segments = [release.version, ...(subPage ? [subPage] : [])];
      const relativeSource = `mozilla/firefox/releases/${segments.join('/')}/index.md`;
      const file = path.join(
        versionDirectory,
        ...(subPage ? [subPage] : []),
        'index.md',
      );
      const { keys, body } = parseFrontmatter(readFileSync(file, 'utf8'));
      const { body: converted, hasNote } = convertBody(body, {
        mdn,
        years,
        file: relativeSource,
      });

      // Only a sub-page's `title` is written. A release page's title is
      // derivable from the version — see `_release-note.ts` beside the route
      // — and so is every page's date, which the build reads from BCD;
      // writing a derivable value would only give it a second place to be
      // wrong. A sub-page's title is prose ("Updating extensions for
      // Firefox 3") that nothing in our tree can reconstruct, so it is
      // carried across. MDN's `slug`, `page-type` and `sidebar` describe the
      // page's place in MDN's tree rather than ours.
      const title = subPage ? keys.get('title') : undefined;
      if (subPage && title === undefined) {
        throw new Error(`no title in frontmatter for ${relativeSource}`);
      }

      await writePage(
        {
          command: 'import:release-notes',
          source: relativeSource,
          title,
          body: converted,
          hasNote,
        },
        path.join(OUTPUT_DIR, ...segments),
        path.dirname(file),
      );
      written += 1;
    }
  }

  if (skipped.length > 0) {
    console.log(`No MDN page for: ${skipped.join(', ')}`);
  }
  console.log(
    `Wrote ${written} notes from mdn/content@${checkout.sha.slice(0, 12)}`,
  );
}

await main();
