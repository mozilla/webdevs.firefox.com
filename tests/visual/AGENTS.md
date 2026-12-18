# Visual regression testing

`README.md` here is the guide; read it before changing anything in this directory. This file is the short version of what binds, including from outside it.

**It is local-only.** There is no bucket yet, so the baseline store is `.vrt/store/`, gitignored — baselines don't travel between machines and there is no CI job. Phases 3–7 of `plans/visual-regression-testing-plan.md` are unbuilt, and the README's "Not yet built" section says what that leaves.

**Everything runs in Docker**, so the pixels don't depend on whose machine produced them. `pnpm vrt` builds the site, hydrates the baseline and runs the matrix; `pnpm vrt:accept` promotes a run and rewrites the hash file, leaving it unstaged for you to review.

**The browsers are deliberately not pinned.** All five are fetched at image build time from the vendors' current releases, so `stable` tracks what ships today and `prerelease` what is in beta today — a rendering change in a browser release is a signal worth having, not noise to engineer away. The cost is that a failure has two possible causes, so every run prints the versions it drove and each baseline folder carries a `versions.json`. Check those before assuming a diff is yours.

**There is one set of specimen pages, not two.** `src/pages/test/` is the only home for pages that exist to be looked at, and `targets.ts` is a list of routes and how to shoot them, holding no markup. A separate set of VRT-only fixtures would drift from the specimens and would mean a state added to one went unscreenshotted by the other. `src/pages/_test/AGENTS.md` covers writing them.

Three things bind from outside this directory:

- **There is no VRT Astro config and no VRT build.** `pnpm vrt` runs `INCLUDE_TEST_PAGES=1 astro build` — the same build `pnpm check` does — and screenshots `dist/`. So a screenshot is of the site as built, not of a VRT-only variant of it. Animation overrides, scrollbar suppression and an eager-images script were each tried and each removed once measured; the README's "What is not stabilized" records what they did and why they were wrong. Don't add one back without emptying it out first and showing the failure it prevents.
- **`.vrt/` is ignored by git, ESLint, Prettier and the dev server's watcher.** The last one matters in practice: a run writes thousands of trace artifacts, and without it `pnpm dev` logs a `[watch]` line for each.
- **Screenshots are re-compressed with `sharp` before storage** — losslessly, the same pixels 20–30% smaller. `sharp` is already a dependency here, so this costs nothing but the encode. Keep the explicit `palette: false`: without it, `effort`, `quality`, `colours` or `dither` quietly switch on palette quantization, which is lossy and once made freshly accepted baselines fail. They stay PNG deliberately: a smaller format like JPEG XL would save more, but Playwright picks its image comparator from the file extension and implements only PNG and JPEG, so anything else means decoding both sides by hand and giving up the report's Diff and Slider views.
