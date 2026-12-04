/**
 * Whether a production build includes the test pages without being asked.
 *
 * For now it does: the specimen pages ship with the main deploy. Set this to `false` to go back to building them
 * only in dev and with `INCLUDE_TEST_PAGES` set — the flag, the gate below and the dynamic routes all stay in place
 * so that this is the only line to change. Widened to `boolean` so neither value reads as an always-true condition.
 */
const shouldShipTestPages = true as boolean;

/**
 * Whether this build includes the test pages.
 *
 * The specimen pages under `src/pages/test/` check the site's styles against the design — they are not part of the
 * site proper. Dev always includes them, so `pnpm dev` needs no flag. A build includes them when `shouldShipTestPages`
 * is on, or with `INCLUDE_TEST_PAGES` set:
 *
 * ```sh
 * INCLUDE_TEST_PAGES=1 pnpm build
 * ```
 *
 * A switched-off page is absent from the production build entirely rather than present and hidden.
 */
export const isEnabled = (): boolean =>
  shouldShipTestPages ||
  import.meta.env.DEV ||
  Boolean(import.meta.env.INCLUDE_TEST_PAGES);

/**
 * The `getStaticPaths` a test page exports to gate itself.
 *
 * Every test page is a dynamic route — a rest parameter, as in
 * `test/buttons/[...slug].astro` — because only a dynamic route runs
 * `getStaticPaths`, and returning no paths is what keeps the page out of the
 * production build. A static `test/buttons.astro` would have no equivalent
 * escape hatch, so the rest parameter is load-bearing rather than decorative.
 *
 * The single path it returns when enabled has `slug: undefined`, which a rest
 * parameter renders at the bare route — `/test/buttons/`, with nothing after
 * it.
 *
 * ```astro
 * export const getStaticPaths = testPagePaths;
 * ```
 */
export const testPagePaths = (): { params: { slug: undefined } }[] =>
  isEnabled() ? [{ params: { slug: undefined } }] : [];
