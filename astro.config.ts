import {
  defineConfig,
  fontProviders,
  passthroughImageService,
} from 'astro/config';

import { satteri } from '@astrojs/markdown-satteri';
import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';
import css from 'shiki/langs/css.mjs';
import html from 'shiki/langs/html.mjs';
import javascript from 'shiki/langs/javascript.mjs';
import shellscript from 'shiki/langs/shellscript.mjs';
import tsx from 'shiki/langs/tsx.mjs';

import { bcdData } from './lib/bcd.ts';
import { writeCssModuleTypes } from './lib/css-module-types.ts';
import { codeTheme } from './lib/markdown/code-theme.ts';
import { cssGrammarPatch } from './lib/markdown/css-grammar-patch.ts';
import { codeWidths } from './lib/markdown/code-widths/plugin.ts';
import { transformerCodeProseEnd } from './lib/markdown/code-prose-end.ts';
import { transformerIndentWrap } from './lib/markdown/code-widths/indent-wrap.ts';
import { definitionGroups } from './lib/markdown/definition-groups.ts';
import { looseBlocks } from './lib/markdown/loose-blocks.ts';
import { proseComponents } from './lib/markdown/prose-components.ts';
import { specimenExamples } from './lib/markdown/specimen-examples.ts';
import { tableScroll } from './lib/markdown/table-scroll.ts';

// https://astro.build/config
export default defineConfig({
  site: 'https://webdevs.firefox.com',
  integrations: [bcdData(), preact(), mdx()],
  /*
   * Pages live at URLs ending in a slash. This also makes the dev server's
   * Astro.url match the build's: without it, dev reports an index page as
   * `/release-notes` while the build says `/release-notes/`.
   */
  trailingSlash: 'always',
  build: {
    format: 'preserve',
  },
  image: {
    /*
     * Don't re-encode images. We're professionals. Honest.
     */
    service: passthroughImageService(),
  },
  markdown: {
    shikiConfig: {
      /* Syntax colors, resolved through light-dark() in tokens.css */
      theme: codeTheme,
      /*
       * Loaded up front because the MDX grammar highlights through other
       * grammars without loading them. Its imports and JSX are handed to
       * `source.tsx`, and a fenced block inside an MDX sample to that
       * block's language, but all of those are `embeddedLangsLazy`: used if
       * present and silently skipped if not. Astro loads only the language a
       * block names, `mdx`, so the JSX came out as plain text. Worse, Astro
       * shares one highlighter across the build and keeps whatever it has
       * loaded, so the result depended on whether an earlier block had
       * happened to pull in `tsx` — which made the same sample's colors
       * depend on build order.
       *
       * `tsx` is the one MDX itself needs. The rest are the languages the
       * specimens nest inside their MDX samples; a block in another language
       * nested the same way would still render plain, and belongs here.
       *
       * `cssGrammarPatch` scopes the modern CSS the stock grammar doesn't
       * know — see its doc comment.
       */
      langs: [
        ...tsx,
        ...javascript,
        ...css,
        ...html,
        ...shellscript,
        ...cssGrammarPatch,
      ],
      transformers: [
        /* Responsive code block widths */
        transformerIndentWrap(),
        /* Keeps the prose rules out of the code */
        transformerCodeProseEnd(),
      ],
    },
    processor: satteri({
      features: { definitionList: true },
      mdastPlugins: [looseBlocks, codeWidths],
      hastPlugins: [definitionGroups, tableScroll],
    }),
  },
  vite: {
    server: {
      watch: {
        /*
         * A visual regression run writes continuously into `.vrt/` — the
         * built fixture site, every screenshot, and Playwright's trace
         * artifacts, which are thousands of small files. The dev server
         * has no reason to watch any of it, and left alone it logs a
         * `[watch]` line per file while a run is in progress.
         */
        ignored: ['**/.vrt/**'],
      },
    },
    build: {
      /*
       * The oldest browsers Lightning CSS, which minifies the built CSS, may
       * assume. Left unset it assumes every browser implements every draft,
       * and writes some of them out: `animation-timeline: view()` came back
       * folded into the `animation` shorthand, a Level 2 syntax that was
       * withdrawn over a parsing ambiguity and that nothing implements, which
       * made the whole declaration invalid and the parallax silently dead in
       * the built site while dev, which doesn't minify, was fine. That is
       * parcel-bundler/lightningcss#1283, open, with an unreviewed fix in
       * #1306; Astro closed its own copy as upstream.
       *
       * The list has to keep a non-Chromium browser in it. Lightning CSS
       * takes the shorthand from MDN's data, which has Chrome supporting it
       * since 115 and records the caveat in a `partial_implementation` flag
       * that doesn't reach the check, so it folds whenever every listed
       * browser is Chromium. Firefox and Safari are what hold this open, not
       * the version numbers.
       *
       * Recent versions rather than a wide baseline, because the lowering it
       * does below them is worse than the modern syntax it avoids: an older
       * Safari or Firefox turns every `light-dark()` into a pair of rules and
       * flattens all the nesting, and lowered `light-dark()` no longer
       * answers to a pinned `color-scheme`, which is how the footer and the
       * code blocks get their colors. The numbers are each browser's current
       * stable release as of December 2026, so this is not a claim about what
       * the site supports. Everything older degrades, as it did before.
       *
       * It has to be `build.cssTarget`: the minify path spreads
       * `css.lightningcss` first and then overwrites `targets` with this.
       */
      cssTarget: ['chrome159', 'edge159', 'firefox162', 'safari27.3'],
    },
    plugins: [proseComponents(), specimenExamples()],
    resolve: {
      extensions: [
        '.astro',
        '.mjs',
        '.js',
        '.mts',
        '.ts',
        '.jsx',
        '.tsx',
        '.json',
      ],
    },
    css: {
      modules: {
        getJSON: writeCssModuleTypes,
      },
    },
  },
  fonts: [
    {
      // Local rather than Fontsource: Fontsource has no italic for this
      // family, and a family cannot span two providers.
      provider: fontProviders.local(),
      name: 'Mozilla Text',
      cssVariable: '--font-mozilla-text',
      options: {
        variants: [
          {
            weight: '200 700',
            style: 'normal',
            src: ['./src/assets/fonts/MozillaText-Variable.woff2'],
          },
          {
            weight: '200 700',
            style: 'italic',
            src: ['./src/assets/fonts/MozillaTextItalic-Variable.woff2'],
          },
        ],
      },
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Mozilla Headline',
      cssVariable: '--font-mozilla-headline',
      weights: ['200 700'],
      styles: ['normal'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Inconsolata',
      cssVariable: '--font-inconsolata',
      weights: ['200 900'],
      styles: ['normal'],
      fallbacks: ['monospace'],
    },
  ],
});
