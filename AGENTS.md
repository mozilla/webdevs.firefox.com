# webdevs.firefox.com

Astro static site for Firefox's web developer audience. Built from the `Firefox_for_Developers` Figma file.

Most work here is writing content; some is developing the site. This file holds only what applies to both, plus a map to the rest. Developer guidance lives in nested `AGENTS.md` files, which load when an agent reads a file in that directory, and in project skills under `.claude/skills/`, which load by task — see "Where the rest lives".

## Commands

| Command       | Purpose                                                     |
| ------------- | ----------------------------------------------------------- |
| `pnpm dev`    | Dev server                                                  |
| `pnpm check`  | Prettier + build + ESLint + tests (run before commits)      |
| `pnpm build`  | Production build, then `astro check` and `tsc`              |
| `pnpm format` | Write Prettier formatting                                   |
| `pnpm test`   | Unit tests for `lib/` and `tests/visual/`, on Node's runner |
| `pnpm vrt`    | Visual regression run — see `tests/visual/AGENTS.md`        |

## Writing

These apply to everything: content, code, comments and commit messages.

**Use US spelling everywhere** — comments, doc comments, commit messages, plans, markdown, identifiers and any text the site renders. So `color`, `behavior`, `center`, `gray`, `optimize`, `defense`, not the `-our-`/`-re`/`-ise` forms.

It is a consistency rule rather than a style one: CSS and the DOM are US-spelled (`color-scheme`, `currentColor`) and the token names built from them are too, so one spelling means a search for `color` finds the discussion as well as the declaration.

MDN content imported into `src/content/release-notes/` and `src/content/experiments/` is excluded: it is copied verbatim and the importers (`lib/release-notes/` and `lib/experimental-features/`, sharing `lib/mdn-content/`) are re-runnable, so edits there would be overwritten. Don't hand-edit those files at all.

**Don't hard-wrap markdown.** In `.md` and `.mdx` files each paragraph and list item is one line, and editors do the wrapping. `.prettierrc` sets `proseWrap: "never"` for them, so `pnpm format` unwraps anything written wrapped in `.md`. It does not touch `.mdx` (see "MDX is not formatted" below), so there it is on the author. A wrapped paragraph made every reflow a diff of the whole paragraph, and gave MDX continuation lines to misread: Prettier splits a continuation line that starts with an inline tag off into a block of its own.

Definition lists are written with the `: description` line directly under its term, no blank line between them. Prettier does not know definition lists, and reads that pair as one paragraph and joins it, but no MDX is formatted, so only the release-note importer meets this. Its converter puts a blank line between term and description, which Prettier leaves alone, and `lib/mdn-content/write.ts` takes it back out once the page is formatted.

**MDX is not formatted.** `.prettierignore` excludes every `.mdx`, because Prettier's MDX parser predates MDX 2 ([prettier/prettier#12209](https://github.com/prettier/prettier/issues/12209)) and rewrites valid MDX 3 into something that no longer compiles — a component whose body ends in an indented list, closed on the next line, has its closing tag pulled into the last list item. Revisit when Prettier parses MDX 3. Oxfmt is no alternative: it hands MDX to Prettier. The one exception is the release-note importer, which formats its own output through Prettier's API (which ignores `.prettierignore`) to unwrap MDN's sentence-per-line source; the converter's output is a narrow, known shape, and the build compiles every note.

## Writing content

**Load the `write-blog-post` skill** to write or edit a post or add an author. The references it works from are written for authors and are worth reading directly:

- `docs/frontmatter.md` — every frontmatter field, per content type.
- `docs/prose-components.md` — everything usable in a page body: markdown, components, code-fence options. Each one is demonstrated on a specimen page under `/test/prose/` in `pnpm dev`.

Posts are `src/content/blog/<year>/<slug>/index.mdx`, published at `/blog/<year>/<slug>/`. The URL's year comes from the frontmatter `date`, and the build fails if the year folder disagrees with it. `author` names a file in `src/content/authors/`.

The posts there now are placeholders converted from jakearchibald.com, with interactive demos replaced by a note. Replace them rather than polishing them.

## Developing the site

### Rules that bind everywhere

- **Load the `site-css` skill before writing or reviewing any CSS** — `src/styles/`, an Astro `<style>` block or a `*.module.css`. CSS is spread across too many directories for a nested file to catch it.
- **Before touching the design** — implementing a frame, measuring spacing, checking a component against the design, or adding a color token that needs a dark value — load the `figma-shared-design` skill, and `figma-design-to-code` before calling `get_design_context` itself. Two rules bind even when you never open Figma: never invent a dark-mode value, and never snap a measured value to the nearest token to make it look tokenized.
- **`docs/` is the author-facing reference, and changes with the code.** Adding, changing or removing a prose component or code-fence option means updating `docs/prose-components.md` in the same change; a frontmatter schema change means updating `docs/frontmatter.md`. Keep them brief: they are for authors, not a second copy of the doc comments.

### Astro

- Import with the `~/*` alias (→ `src/*`), not deep relative paths.
- Components take a `Props` interface; `strictest` TS means optional props need explicit `| undefined`.
- `MainLayout` is the bare document shell (head, fonts, global CSS). `SiteLayout` extends it with the header, footer and skip link — pages should use `SiteLayout` unless they deliberately want no chrome.
- Fonts are configured in `astro.config.ts` and rendered by `<Font>` in `MainLayout`. Both families are variable, weights 200–700. Mozilla Headline comes from Fontsource, whose latin subset is markedly smaller than the foundry file. Mozilla Text is self-hosted from `src/assets/fonts/` instead, because Fontsource has no italic for it and one family cannot span two providers. Only the upright faces are preloaded, so the italic file is fetched only when italic text appears.
- `build.format: 'preserve'` — keep file paths as authored.
- `build.cssTarget` pins the browsers Lightning CSS minifies for, and is load-bearing in both directions — unset it emits draft syntax nothing implements, lower it and `light-dark()` stops answering to a pinned `color-scheme`. Its comment in `astro.config.ts` has the whole story. Minified CSS is only in the built site, so a bug here is invisible in `pnpm dev`.

### Fetched data

`data/` holds data fetched at the start of each `astro build` and `astro dev`, gitignored so it is never stale between commits. `src/` imports it as `~/data/…`; `lib/` is for build tooling and `src/` doesn't import it. Today that is only BCD's `firefox.json` (`lib/bcd.ts`), which supplies every release note's date, URL year and channel label.

A build fails if the fetch does, because the daily deploy is what keeps the channel labels current. `USE_STALE_BCD=1` skips the fetch when a copy exists, for building offline.

### Toolchain and CI

The build runs before both `astro check` and ESLint, because it generates the CSS Module declarations that their type-aware rules read — see `lib/css-module-types.ts`. CI is ordered the same way.

pnpm is the package manager. Its version is pinned in `package.json`, and pnpm 10 or later switches to that version itself. Node is pinned twice in `package.json`: `devEngines.runtime` is the version pnpm downloads and runs scripts with, and `engines.node` is what CI's `setup-node` reads. `engineStrict` in `pnpm-workspace.yaml` fails an install if the two disagree, so change both together. pnpm 11 and later ignore `.npmrc` for anything but auth and registry settings, so neither pin can live there.

CI runs `pnpm run format:check`, `pnpm run build`, `pnpm run lint` and `pnpm run test` on every PR, in that order. It runs them as separate steps rather than calling `pnpm check`, because that script is `;`-separated and so exits with only `test`'s status — a broken build would leave CI green.

### Blog routes

`src/pages/blog/_posts.ts` is the one place posts are loaded, sorted and given their URLs. The index is 20 posts a page: `/blog/`, then `/blog/page/2/` and up; there is no year index, so `/blog/2026/` 404s. A post renders through `ArticleLayout`, with the author block and Latest Posts in its `article-end` and `panel-end` slots.

Latest Posts and `/rss.xml` list one stream: posts plus the release notes of every _shipped_ Firefox version, merged by date in the pure, tested `src/pages/_stream.ts` and built by `allEntries()` in `_posts.ts`. A release row links to its notes; the index lists posts alone. The feed is the newest 30 of that stream, with its item logic in the pure, tested `src/pages/_feed-items.ts`, so a release joins it on the first daily deploy after it ships.

No tags yet, so no filters and no hero pills, though the design has both.

### Where the rest lives

**Nothing under a routed directory of `src/pages/` can hold an `AGENTS.md`**: Astro builds every `.md` file there into a page. Only `_`-prefixed directories escape routing, which is why the test-page guide is in `src/pages/_test/` and won't load by itself when you open a file in `src/pages/test/`. Read it first.

Other nested files load on their own once an agent reads a file beside them; this table is for finding them sooner.

| Working on | Read |
| --- | --- |
| Any CSS: layout, units, breakpoints, tokens, nesting | `site-css` skill |
| Components, especially shared Preact ones; header and footer | `src/components/AGENTS.md` |
| The markdown pipeline: prose mapping, plugins, code blocks, syntax theme | `lib/markdown/AGENTS.md` |
| Specimen pages under `/test/` | `src/pages/_test/AGENTS.md` |
| Visual regression testing | `tests/visual/AGENTS.md`, then its README |
| Anything checked against Figma | `figma-shared-design` skill |
| Updating dependencies, Node or pnpm | `update-deps` skill |
