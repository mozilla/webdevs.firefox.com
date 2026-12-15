/**
 * One test per shot: page × width × scheme, within a browser project.
 *
 * The shot's name is its key in the store —
 * `<target>/<browser>/<width>/<scheme>.png` — and `snapshotPathTemplate`
 * writes it straight into `.vrt/<tier>/baseline/`, so hydrating a baseline
 * folder into that directory needs no translation between the two layouts.
 *
 * A test per shot rather than one test looping over widths, so the report
 * names the thing that changed and a failure at 375 doesn't stop 1440 from
 * being captured.
 *
 * Every capture is also written to `.vrt/<tier>/current/` under that same
 * key, whether it matched or not. `toHaveScreenshot` does write a changed shot
 * to the results directory, but under Playwright's own flattened naming of
 * the *test* rather than the snapshot path — and recovering a key with
 * slashes in it from a name that joined them with `-` is ambiguous the
 * moment a segment contains a hyphen, which `firefox-beta` does. Writing
 * the file ourselves means `pnpm vrt:accept` reads an unambiguous tree, and
 * it gets the unchanged shots too, so accept never has to merge the run
 * with the hydrated baseline to reconstruct what the run produced.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { expect, test } from '@playwright/test';
import sharp from 'sharp';

import {
  targets,
  targetRoute,
  targetSchemes,
  targetWidths,
  VIEWPORT_HEIGHT,
} from '../targets.ts';
import { currentDirectoryFor, tier } from './config.ts';

const currentDirectory = currentDirectoryFor(tier());

for (const target of targets) {
  test.describe(target.id, () => {
    for (const width of targetWidths(target)) {
      for (const scheme of targetSchemes(target)) {
        test(`${width} ${scheme}`, async ({ page }, testInfo) => {
          await page.emulateMedia({ colorScheme: scheme });
          await page.setViewportSize({ width, height: VIEWPORT_HEIGHT });

          await page.goto(targetRoute(target), { waitUntil: 'load' });

          /*
           * Both families are variable webfonts, and without this you
           * intermittently screenshot the fallback. `load` is not enough on
           * its own: a font is fetched by the CSS that references it, and
           * that fetch can still be in flight when `load` fires.
           */
          /* eslint-disable-next-line unicorn/isolated-functions --
             `document` is the page's, not this module's: the body of a
             `page.evaluate` callback is serialized and run in the browser,
             which the rule cannot see. */
          await page.evaluate(() => document.fonts.ready);

          /*
           * `load` does not wait for a lazy image the browser hasn't chosen
           * to fetch yet, and `Img` and markdown images are lazy by default
           * — at `load`, most of `/test/prose/images/` is still unfetched in
           * every browser. A `fullPage` capture doesn't trigger them either.
           *
           * Switching an image to eager starts its deferred fetch at once,
           * per spec, and `decode()` then settles when the pixels are ready
           * to paint, which `load` alone does not promise for
           * `decoding="async"`. This runs after `load`, so it changes only
           * when the images arrive, not what the page looks like once they
           * have. A broken image rejects, and is shot as broken.
           *
           * A locator rather than `document.images`, because Playwright's
           * CSS engine pierces open shadow roots and `document.images` only
           * lists the document's own tree. Closed roots and iframes are out
           * of reach of both; nothing here uses either.
           */
          await page
            .locator('img')
            .evaluateAll(async (images: HTMLImageElement[]) => {
              for (const image of images) image.loading = 'eager';
              await Promise.allSettled(images.map((image) => image.decode()));
            });

          /*
           * The key as path segments, not as one slashed string. Playwright
           * sanitizes a string name before using it as a file path, and
           * that turns every `/` into `-` — the baseline tree would come
           * out flat as `buttons-firefox-1440-light.png` while the store's
           * layout is nested, and a name with a hyphen already in it
           * (`firefox-beta`) could not be parsed back. An array is joined
           * with the path separator instead, so the two layouts agree.
           */
          const segments = [
            target.id,
            testInfo.project.name,
            String(width),
            `${scheme}.png`,
          ];
          const key = segments.join('/');

          /*
           * Taken once and asserted against, rather than letting
           * `toHaveScreenshot` capture its own: the matcher retakes until
           * two consecutive frames agree, so a second independent capture
           * could differ from the one it settled on. Passing the buffer
           * means the bytes accepted are exactly the bytes compared.
           */
          const shot = await page.screenshot({
            fullPage: true,
            animations: 'disabled',
            caret: 'hide',
            scale: 'device',
          });

          /*
           * Re-compress before storing. The browsers optimize for capture
           * speed rather than size, and `zlib` level 9 over the same pixels
           * takes 20–30% off — most of it from the tall `fullPage` shots,
           * which are the ones that dominate a baseline.
           *
           * `palette: false` is load-bearing even though it is the default.
           * In sharp, passing `effort`, `quality`, `colours` or `dither`
           * quietly switches on palette mode, which quantizes to 256 colors
           * — lossy, and it once made baselines fail straight after being
           * accepted: the palette is chosen from the whole image, so a few
           * changed pixels anywhere shift colors across the entire page. An
           * explicit `palette` always wins over that, and with it false
           * those options are ignored, so a later tweak cannot bring
           * quantization back. Palette output is about half the size, but
           * it changes the pixels being compared. `adaptiveFiltering` is
           * lossless but made shots larger than the raw capture, so it is
           * left off.
           *
           * Without a palette, `sharp` re-encodes the decoded pixels and
           * PNG's filter-and-deflate has no lossy mode, so only the
           * encoding changes. Keeping the format is the point —
           * a smaller format like JPEG XL would save more, but Playwright
           * picks its comparator from the file extension and implements
           * only PNG and JPEG, so anything else means decoding both sides
           * by hand and giving up the report's Diff and Slider views.
           */
          const stored = await sharp(shot)
            .png({ compressionLevel: 9, palette: false })
            .toBuffer();

          const file = path.join(currentDirectory, key);
          await mkdir(path.dirname(file), { recursive: true });
          await writeFile(file, stored);

          /*
           * Compared as stored, so that what a baseline holds is exactly
           * what a later run is checked against — comparing the raw capture
           * and storing the re-encode would leave the two a step apart.
           */
          expect(stored).toMatchSnapshot(segments);
        });
      }
    }
  });
}
