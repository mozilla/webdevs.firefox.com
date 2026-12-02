# webdevs.firefox.com

Firefox For Web Developers, built with [Astro](https://astro.build/).

## Setup

You need pnpm 10 or later. `package.json` pins the exact pnpm version, and
pnpm switches to that version on its own. The Node version is pinned there
too, in `devEngines.runtime`, and pnpm downloads it and runs scripts with it,
whichever Node you have installed.

```sh
pnpm install
```

## Scripts

### Development

| Command        | What it does                                                        |
| -------------- | ------------------------------------------------------------------- |
| `pnpm dev`     | Starts the dev server, with the test pages under `/test/` included. |
| `pnpm build`   | Builds the production site into `dist/`, then runs type checks.     |
| `pnpm preview` | Serves the built `dist/` locally.                                   |
| `pnpm astro`   | Runs the Astro CLI directly, e.g. `pnpm astro check`.               |

`pnpm build` runs `astro build`, then `astro check` and `tsc --noEmit`. The
build has to come first, because it generates files the type checks read.

### Checks

| Command             | What it does                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------- |
| `pnpm check`        | Runs everything below, with the test pages included in the build. Run it before committing. |
| `pnpm format`       | Rewrites files with Prettier.                                                               |
| `pnpm format:check` | Reports files Prettier would change, without changing them.                                 |
| `pnpm lint`         | Runs ESLint. Needs a build first.                                                           |
| `pnpm test`         | Runs the unit tests with Node's built-in test runner.                                       |

`pnpm check` keeps going after a step fails, and its exit status is only
that of the last step, `test`. Read its output rather than relying on the
exit code. CI runs the steps separately for this reason.

### Content

| Command                     | What it does                                                                     |
| --------------------------- | -------------------------------------------------------------------------------- |
| `pnpm import:release-notes` | Re-imports the Firefox release notes from MDN into `src/content/release-notes/`. |

The import deletes and rewrites the whole directory, so review the result as
a git diff. Each run fetches `mdn/content` again, along with BCD's Firefox
data. Pass `--use-cache` to reuse the last checkout and the BCD file already
in `data/`, which is quicker when iterating on the conversion:

```sh
pnpm import:release-notes --use-cache
```

### Visual regression tests

These run in Docker, so Docker needs to be running.
[`tests/visual/README.md`](tests/visual/README.md) covers them in full.

| Command                      | What it does                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------------------ |
| `pnpm vrt`                   | Builds the site, screenshots it in the stable browsers and compares the shots with the baseline. |
| `pnpm vrt:accept`            | Makes the last run the new baseline.                                                             |
| `pnpm vrt:report`            | Opens the Playwright HTML report for the last run.                                               |
| `pnpm vrt:shell`             | Opens a shell in the container, for debugging.                                                   |
| `pnpm vrt:prerelease`        | The same as `pnpm vrt`, in the beta browsers.                                                    |
| `pnpm vrt:accept:prerelease` | Makes the last beta run the new beta baseline.                                                   |
| `pnpm vrt:report:prerelease` | Opens the report for the last beta run.                                                          |

Arguments to `pnpm vrt` are passed to Playwright, so you can narrow a run:

```sh
pnpm vrt --project=chrome
pnpm vrt --grep footer
```

`pnpm vrt:accept` won't accept a narrowed run. It refuses any run with fewer
screenshots than the full set.

## Environment variables

| Variable               | Used by                                         | Effect                                                                     |
| ---------------------- | ----------------------------------------------- | -------------------------------------------------------------------------- |
| `INCLUDE_TEST_PAGES=1` | `pnpm build`                                    | Builds the test pages under `/test/`, which a production build leaves out. |
| `USE_STALE_BCD=1`      | `pnpm build`, `pnpm dev`                        | Uses the BCD file already in `data/` rather than fetching a new one.       |
| `VRT_TIER=prerelease`  | `pnpm vrt`, `pnpm vrt:accept`, `pnpm vrt:shell` | Uses the beta browsers. The `:prerelease` scripts set this for you.        |

`pnpm dev`, `pnpm check` and `pnpm vrt` always include the test pages.

Only use `USE_STALE_BCD` for local or offline builds. The release notes'
dates and channel labels (Release, Beta, Nightly) come from that file, so
they'll be as out of date as the file is. Without the variable, a build
fails if it can't fetch the file. If there's no file in `data/` yet, it
fetches one anyway.

## Generated files

These are gitignored and created by a build or a run:

- `data/` — BCD's Firefox data, fetched at the start of each build or dev
  server start.
- `*.module.css.d.ts` — types for the CSS Modules, written during the build.
- `dist/` — the built site.
- `.vrt/` — visual regression builds, screenshots and the local baseline.

`pnpm lint` and `astro check` read files from the build, so on a fresh
clone, build before running either.
