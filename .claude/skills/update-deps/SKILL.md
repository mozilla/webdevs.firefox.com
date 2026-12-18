---
name: update-deps
description: How to update this repo's dependencies, Node and pnpm — the update command, the pins that have to move together (Node in two places, Playwright and the VRT Docker image, satteri and its Astro integration), TypeScript held at 6.x, pnpm's release-age policy, and what to check afterwards. Load whenever someone asks to update, upgrade or bump dependencies, Node, pnpm, Astro or any single package.
---

# Updating dependencies

## The update

```sh
pnpm outdated
pnpm update --latest '!typescript'
pnpm update typescript
```

**TypeScript stays on 6.x** — the second command updates it within its range. Moving to a new major is a decision for the user, so ask rather than doing it as part of an update.

`--latest` also bumps `packageManager` (pnpm) and `devEngines.runtime` (Node), and keeps exact pins exact. Everything is a devDependency: this is a static site, so nothing ships to the browser from `node_modules` except through the build.

pnpm's supply-chain policy holds back releases newer than its minimum release age, so `pnpm outdated` can list a version the update then doesn't take. That is intended; don't work around it. `minimumReleaseAgeExclude` in `pnpm-workspace.yaml` is for a specific version that was needed early. An entry names an exact version, so once the update has moved past it, delete it.

## Pins that move together

- **Node is pinned twice in `package.json`**, and the update moves only one of them. Set `engines.node` to the new `devEngines.runtime.version` by hand. `engineStrict` fails every install until they agree, with "Unsupported engine". The root `AGENTS.md` ("Toolchain and CI") explains why there are two.
- **`@playwright/test` is pinned exactly, and `tests/visual/Dockerfile`'s `FROM mcr.microsoft.com/playwright:v<version>-noble` has to match it**: the image carries Playwright's harness and its WebKit build. Check that the tag exists before changing it:

  ```sh
  curl -s https://mcr.microsoft.com/v2/playwright/tags/list | python3 -c "import json,sys; print([t for t in json.load(sys.stdin)['tags'] if t.endswith('-noble')][-5:])"
  ```

  A Playwright bump moves WebKit, which is the one browser the VRT matrix takes from Playwright (`tests/visual/README.md`), so expect WebKit baselines to need re-accepting.

- **`satteri` is pinned exactly to the version `@astrojs/markdown-satteri` depends on.** The plugins in `lib/markdown/` are built with the project's own `satteri` and run inside the integration's, so there must be exactly one copy. After updating, `ls node_modules/.pnpm | grep '^satteri@'` should print one line. If the integration has moved to a newer `satteri`, move the pin to match.
- **`prettier` is pinned exactly**, because a patch release can reformat files. After bumping it, run `pnpm format` and review what changed as part of the update rather than leaving it for the next unrelated commit.

## Checking

Run the CI steps separately, in CI's order: `pnpm check` exits with the tests' status alone.

```sh
pnpm run format:check
USE_STALE_BCD=1 INCLUDE_TEST_PAGES=1 pnpm exec astro build
pnpm exec astro check
pnpm exec tsc --noEmit
pnpm run lint
pnpm test
```

- **New lint errors after a plugin major** (`eslint-plugin-unicorn`, `typescript-eslint`) are new rules. Fix the code to satisfy them; don't disable a rule to finish the update.
- **An Astro, satteri or Shiki update can change rendered output without any check failing.** Run `pnpm vrt` and look at the diffs before accepting them. A browser release can also produce a diff, so check the run's printed browser versions before blaming the update.
- **Re-test known upstream workarounds**, since the update may have fixed one. Search for links to upstream issues (`grep -rn "github.com/.*/issues/" --include=*.ts --include=*.md --include=*.astro lib src AGENTS.md`) and for "Revisit when". If a workaround is no longer needed, remove it and its comment.
- **A running `pnpm dev` keeps the old dependencies in memory.** Tell the user to restart it. Astro allows one dev server per project, so you can't start a second to check.

Never stage or commit the result; leave it for the user to review.
