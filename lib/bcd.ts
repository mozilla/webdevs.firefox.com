import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import type { AstroIntegration } from 'astro';

/**
 * Firefox's entry from `mdn/browser-compat-data`, fetched into `data/` for
 * the site to import as `~/data/bcd-firefox.json`.
 *
 * It is the site's source for release dates, and so for each release note's
 * URL year, its byline and which channel it is on.
 *
 * Fetched as the single `browsers/firefox.json` file rather than taken as an
 * npm dependency: the package is 19 MB, all of it compat tables nothing here
 * reads, to supply one 41 KB file. `data/` is gitignored, since a committed
 * copy would be stale between commits and the point is that it isn't.
 */

const BCD_URL =
  'https://raw.githubusercontent.com/mdn/browser-compat-data/main/browsers/firefox.json';

export const BCD_FILE = path.join('data', 'bcd-firefox.json');

/** Fetches BCD's Firefox data into `BCD_FILE`. */
export async function fetchBcd(): Promise<void> {
  const response = await fetch(BCD_URL);
  if (!response.ok) {
    throw new Error(
      `fetching ${BCD_URL} failed: ${String(response.status)} ${response.statusText}`,
    );
  }
  const body = await response.text();
  // Parsed before writing, so a truncated body can't replace a good file.
  JSON.parse(body);

  mkdirSync(path.dirname(BCD_FILE), { recursive: true });
  writeFileSync(BCD_FILE, body);
}

/**
 * Refreshes `BCD_FILE` at the start of `astro build` and `astro dev`.
 *
 * A build fails if the fetch does: the site deploys daily so that its
 * channel labels stay current, and quietly building from an old copy would
 * defeat that. The dev server falls back to an existing copy instead, so it
 * still starts offline. Anything else — `astro check` among them — uses
 * whatever the build before it left, rather than fetching a second time.
 *
 * `USE_STALE_BCD=1` skips the fetch whenever a copy already exists, for an
 * offline build or a faster loop. It only fetches when there is no copy at
 * all, and the result's channel labels are as old as the file.
 */
export function bcdData(): AstroIntegration {
  return {
    name: 'bcd-data',
    hooks: {
      'astro:config:setup': async ({ command, logger }) => {
        if (command !== 'build' && command !== 'dev') return;
        if (process.env['USE_STALE_BCD'] && existsSync(BCD_FILE)) {
          logger.info(`USE_STALE_BCD is set — using the existing ${BCD_FILE}`);
          return;
        }
        try {
          await fetchBcd();
        } catch (error) {
          if (command === 'build' || !existsSync(BCD_FILE)) throw error;
          logger.warn(
            `${String(error)} — using the existing ${BCD_FILE}, which may be out of date`,
          );
        }
      },
    },
  };
}
