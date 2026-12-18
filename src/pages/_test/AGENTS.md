# Test pages

Specimen pages for checking styles against the design live under `src/pages/test/`, one directory per page, and their MDX content and shared helpers live here in `src/pages/_test/`. This guide lives here rather than beside the pages because Astro would build an `AGENTS.md` in `src/pages/test/` into a page of its own.

**For now they ship with the main deploy.** `shouldShipTestPages` in `src/pages/_test/_test-pages.ts` is on, so every build includes them. That may be reversed, so the dev/test-only machinery below is kept intact rather than removed: setting the constant to `false` is the whole change, and drops the pages from the production build entirely rather than leaving them present and hidden. The table shows the behavior with it off; with it on, `/test/*` is included in every row.

| Command                           | `/test/*` |
| --------------------------------- | --------- |
| `pnpm dev`                        | included  |
| `pnpm build`                      | omitted   |
| `INCLUDE_TEST_PAGES=1 pnpm build` | included  |
| `pnpm check`                      | included  |
| `pnpm vrt`                        | included  |

`pnpm check` sets `INCLUDE_TEST_PAGES=1` for its build step deliberately. A test page is sometimes the only consumer of a piece of `lib/`, and `astro check` only type-checks what the build pulled in — so checking the production build alone leaves that code unchecked and lets a type error reach CI.

## They are also screenshot baselines

The visual regression suite screenshots them (`tests/visual/AGENTS.md`), and there is deliberately one set of specimen pages, not two: a page a human opens to check a component against the design and a page a browser screenshots want the same thing. `tests/visual/targets.ts` is a list of routes and how to shoot them, and holds no markup.

So a new specimen page **may be screenshotted**: pick its layout for what the component needs rather than out of habit. `/test/header/` and `/test/footer/` use `MainLayout`, because `SiteLayout` would render a second copy of the very thing they exist to show.

## Gating

Each page gates itself by exporting the shared `getStaticPaths` from `src/pages/_test/_test-pages.ts`:

```astro
---
import { testPagePaths } from '~/pages/_test/_test-pages';
export const getStaticPaths = testPagePaths;
---
```

That is why every test page is a dynamic route — `test/buttons/[...slug].astro` rather than `test/buttons.astro`. Only a dynamic route runs `getStaticPaths`, and returning no paths is what drops the page from the build; a static page has no equivalent escape hatch. The rest parameter is load-bearing, not decorative. `build.format: 'preserve'` renders the single `slug: undefined` path at the bare `/test/buttons/`.

`/test/` itself is an index of the specimen pages, gated the same way. It lists the directories beside it, so a new page appears there by existing.

`INCLUDE_TEST_PAGES` is declared in `src/env.d.ts`, which `strictest` needs in order to read it off `import.meta.env`.

## Markup or MDX

**Write the page's markup in the `.astro` file.** That is the normal case, as in `test/buttons/`: a component matrix is not authored content, so there is no markdown an author would write that produces it.

**Use MDX only for what is actually authored as markdown** — currently prose and code blocks. Each prose construct has its own page under `test/prose/` — `test/prose/note/`, `test/prose/lists/` and so on — rendered from `_test/prose/<name>.mdx` through the `specimens` collection, and `/test/prose/` lists them from their frontmatter, so the content goes through the real pipeline, `satteri` included, and tests what an author's markdown produces rather than hand-written HTML that could drift from it. MDX content lives in `_test/`, which Astro leaves out of routing, so the file does not become a route of its own.

**One page per construct, not one page of everything.** A deliberate change to the note then changes the `note` shots alone, and a side effect on lists shows up as a `lists` failure rather than as one more diff somewhere down a kitchen-sink page. They are all one route, `test/prose/[specimen]/index.astro`, over the `specimens` collection in `src/content.config.ts` — not a route file each, and not a glob of the MDX modules. A glob, eager or lazy, puts every specimen in that route's module graph, which gave every page every component's CSS and so would have let a side effect in one show up on all of them; `render()` gives a page only its own entry's styles. So a new specimen is an MDX file with a `title` and `description` and nothing else: the index lists it and `tests/visual/targets.ts` screenshots it by reading the directory.

Rendering through a collection matters for a second reason: it is how a release note renders, so a component-style propagation failure (see `lib/markdown/AGENTS.md`) shows up on the specimens too.

**Write each demo as an ` ```mdx example ` fence.** `lib/markdown/specimen-examples.ts` expands it, in the specimens only, into the fence's contents followed by a code block of the same source, so every demo shows the markup that made it and the two cannot drift. Use a longer fence when the example contains one, as in `code.mdx`, and keep the explanation outside the fence, where it renders as prose rather than appearing in the source an author copies.

`code.mdx`'s input formatting is the thing under test, so it must not be Prettier's own output — which it isn't, since no MDX is formatted.

The blog specimens, `/test/blog-index/` and `/test/blog-post/`, render from fixed data in `_test/blog/fixture.ts`, so their screenshots don't move when a post is added.

## MDX traps

Two, both of which have already produced wrong output here:

- **Bare text on its own line inside a JSX block is still markdown**, so MDX wraps it in a `<p>`. In a blockquote footer that paragraph inherits the `blockquote p` rule and overrides the footer's own `body-xs`. Use the `Blockquote` component rather than hand-writing the footer.
- **Don't write an explicit `<p>` around multi-line slot content** — MDX adds its own, giving invalid nested `<p><p>`. Leave the text bare and let MDX make the paragraph.
