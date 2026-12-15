import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { convertBody } from '../mdn-content/convert.ts';
import { CACHE_DIR, fetchContent } from '../mdn-content/fetch.ts';
import { Mdn } from '../mdn-content/mdn.ts';
import { parseFrontmatter } from '../mdn-content/parse.ts';
import { writePage } from '../mdn-content/write.ts';
import { releasesFrom } from '../release-notes/release-dates.ts';

/**
 * Imports MDN's "Experimental features in Firefox" page as MDX, for
 * `/experiments/`.
 *
 * Run with `pnpm run import:experimental-features`. It is the release-note
 * import pointed at one page, so it shares that import's checkout, converter
 * and writer in `lib/mdn-content/`, and its guarantees: re-runnable, the git
 * diff is the human check, and an unknown macro or alert type aborts the run.
 * `--use-cache` reuses the checkout and BCD data either import fetched last.
 *
 * BCD is read for the same reason the release notes read it: the page links
 * to release notes, and a local release-note URL carries its year.
 */

const SOURCE = 'mozilla/firefox/experimental_features/index.md';
const OUTPUT_DIR = 'src/content/experiments';

async function main(): Promise<void> {
  const shouldUseCache = process.argv.includes('--use-cache');
  const releases = await releasesFrom(1, shouldUseCache);
  const years = new Map(releases.map((r) => [r.version, r.year]));

  console.log(`Fetching mdn/content${shouldUseCache ? ' (cached)' : ''}…`);
  const checkout = fetchContent(CACHE_DIR, shouldUseCache);
  const mdn = new Mdn(checkout.root);
  const file = path.join(checkout.root, SOURCE);

  const { keys, body } = parseFrontmatter(readFileSync(file, 'utf8'));
  const title = keys.get('title');
  if (title === undefined) throw new Error(`no title in ${SOURCE}`);
  const { body: converted, hasNote } = convertBody(body, {
    mdn,
    years,
    file: SOURCE,
  });

  // Rewritten from scratch, so an asset removed upstream doesn't linger.
  rmSync(OUTPUT_DIR, { recursive: true, force: true });
  await writePage(
    {
      command: 'import:experimental-features',
      source: SOURCE,
      title,
      body: converted,
      hasNote,
    },
    OUTPUT_DIR,
    path.dirname(file),
  );

  console.log(
    `Wrote ${OUTPUT_DIR}/index.mdx from mdn/content@${checkout.sha.slice(0, 12)}`,
  );
}

await main();
