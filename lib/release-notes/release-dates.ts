import { existsSync, readFileSync } from 'node:fs';

import { BCD_FILE, fetchBcd } from '../bcd.ts';

/**
 * Firefox release dates, from `mdn/browser-compat-data`.
 *
 * MDN's release notes have no date in their frontmatter, only prose in
 * inconsistent forms, and two versions (23 and 25) have no date at all. BCD
 * has a `release_date` for every version, so it settles which releases are in
 * scope and the year each cross-link's URL needs.
 *
 * The site derives the same years from the same file at build time — see
 * `lib/bcd.ts` — so the two agree as long as BCD doesn't move a release
 * across a new year between an import and a build.
 *
 * Refetched on every run, alongside the content itself; `--use-cache` reuses
 * the copy in `data/` if there is one.
 */

interface BcdRelease {
  release_date?: string;
}

interface BcdFirefox {
  browsers?: { firefox?: { releases?: Record<string, BcdRelease> } };
}

export interface Release {
  version: string;
  /** ISO `YYYY-MM-DD`. */
  date: string;
  year: number;
}

async function loadFirefoxData(shouldUseCache: boolean): Promise<BcdFirefox> {
  if (!shouldUseCache || !existsSync(BCD_FILE)) await fetchBcd();
  return JSON.parse(readFileSync(BCD_FILE, 'utf8')) as BcdFirefox;
}

/**
 * Every numeric Firefox release at or above `minVersion`, with its date,
 * sorted by version.
 */
export async function releasesFrom(
  minVersion: number,
  shouldUseCache: boolean,
): Promise<Release[]> {
  const data = await loadFirefoxData(shouldUseCache);
  const releases = data.browsers?.firefox?.releases;
  if (!releases) {
    throw new Error('no browsers.firefox.releases in BCD data');
  }

  const out: Release[] = [];
  for (const [version, info] of Object.entries(releases)) {
    if (!/^\d+(\.\d+)?$/.test(version) || Number(version) < minVersion)
      continue;
    const date = info.release_date;
    if (date === undefined || date === '') {
      // BCD has a date for every version today. If that ever changes, the
      // page's URL can't be built, so stop rather than invent one.
      throw new Error(`no release_date in BCD for Firefox ${version}`);
    }
    out.push({ version, date, year: Number(date.slice(0, 4)) });
  }

  return out.toSorted((a, b) => Number(a.version) - Number(b.version));
}
