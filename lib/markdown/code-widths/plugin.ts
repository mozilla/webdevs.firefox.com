import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineMdastPlugin } from 'satteri';
import type { Custom, MdastNode, MdastVisitorContext } from 'satteri';

import {
  formatVariants,
  hasParser,
  stripBuildDirectives,
  TIERS,
} from './format.ts';

/* Both derived from satteri's own exports rather than imported from
   `@types/mdast`, which is only present here as satteri's dependency — the
   same reasoning as in `definition-groups.ts`. */

/** A fenced code block. */
type Code = Extract<MdastNode, { type: 'code' }>;
/** What a `Custom` node may hold, which is narrower than `MdastContent`. */
type Child = NonNullable<Custom['children']>[number];

/**
 * Formats every code block at several print widths, so the reader gets the
 * one laid out for the space the block actually has.
 *
 * A code sample has to pick a line length, and on the web there is no single
 * right one: the same block sits in a 79-character column at full desktop
 * measure and a 40-character one on a phone. Formatting once means either
 * wasting the desktop measure or overflowing the phone, and the usual
 * fallbacks are worse — horizontal scrolling is miserable on a phone, and
 * `white-space: pre-wrap` breaks lines mid-expression with no indentation
 * continuation, which for code is actively misleading.
 *
 * So each block is run through Prettier at each width in `TIERS`, every
 * distinct result is emitted, and the container queries in `prose.css` show
 * the widest one that fits.
 *
 * This runs at mdast, before Astro's Shiki step — a hast plugin matching any
 * `pre` in the tree — so each variant is highlighted with the project's
 * configured theme and transformers rather than this plugin instantiating a
 * highlighter or hand-rolling highlighted markup.
 *
 * Both objections you would expect measure far smaller than they sound. The
 * variants are near-identical text, so a compressor eats them: three
 * highlighted variants of a twelve-line snippet came to 1.2x one variant over
 * brotli. And most blocks don't reflow at all — they format the same at every
 * width, which the widest-first short-circuit in `format.ts` establishes
 * after a single Prettier call, and they emit one `pre` exactly as they would
 * have without this plugin.
 *
 * Every block is wrapped in `.code-block` whether it has variants or not, so
 * one set of rules owns the block's background, padding and query container
 * however the block was treated. A block with a `title` is a `figure` rather
 * than a `div`, with the title as its `figcaption` — see `block`.
 */
export const codeWidths = defineMdastPlugin({
  name: 'code-widths',

  async code(node, context) {
    const { lang, meta, noFormat, title, width } = parseFence(node);
    const block = (children: Child[]): Child => wrap(children, title);

    /** The author's language and meta, carrying `value` instead, with its
        build-time directives removed unless `verbatim`. */
    const fence = (value: string, { verbatim = false } = {}): Child => ({
      type: 'code',
      lang: node.lang,
      meta,
      value: verbatim ? value : stripBuildDirectives(value),
    });

    /* `no-format` ships exactly what the author wrote, directives included:
       nothing acted on a `prettier-ignore` in it, so it is content rather
       than a build instruction. That is what lets a specimen show the MDX
       for a block that uses one. */
    if (noFormat) {
      context.replaceNode(node, block([fence(node.value, { verbatim: true })]));
      return;
    }

    /* A block written on a bare fence ships as authored and says nothing
       about it. */
    if (lang === undefined) {
      context.replaceNode(node, block([fence(node.value)]));
      return;
    }

    const variants = await formatVariants(node.value, lang, {
      tiers: width === undefined ? TIERS : [width],
    });

    if (variants === undefined) {
      /* A language with no parser is expected. A block that should have
         formatted and didn't is worth a line in the build log, so an author
         finds out rather than silently shipping their own layout. */
      if (hasParser(lang)) warn(context, node, lang);

      context.replaceNode(node, block([fence(node.value)]));
      return;
    }

    /* One variant is the common case, and it gets no variant wrapper at all —
       the same `.code-block > pre` an opted-out block produces. */
    if (variants.length === 1) {
      context.replaceNode(node, block(variants.map(({ code }) => fence(code))));
      return;
    }

    context.replaceNode(
      node,
      block(
        variants.map(({ code, tiers }) => ({
          type: 'codeVariant',
          data: {
            hName: 'div',
            /* Every width this variant serves, so the container queries can
               show it by the tier that matched rather than by position. */
            hProperties: {
              class: [
                'code-variant',
                ...tiers.map((tier) => `tier-${String(tier)}`),
              ].join(' '),
            },
          },
          children: [fence(code)],
        })),
      ),
    );
  },
});

/**
 * Tells the author about a block that asked to be formatted and couldn't.
 *
 * `context.report` is the API for this, but satteri collects its diagnostics
 * into an array the compile step never surfaces, so nothing reaches the build
 * log.
 * A plain `console.warn` does, and carries the file and the block's opening
 * line, which is enough to find it.
 */
function warn(
  context: MdastVisitorContext,
  node: Readonly<Code>,
  lang: string,
): void {
  const file =
    context.fileURL === undefined
      ? 'markdown'
      : path.relative(process.cwd(), fileURLToPath(context.fileURL));
  const [opening = ''] = node.value.split('\n', 1);

  console.warn(
    `[code-widths] ${file}: Prettier could not format a \`${lang}\` block, ` +
      `so it ships as authored. It starts: ${opening.trim()}`,
  );
}

/**
 * The block wrapper: the query container, and what the CSS hangs off.
 *
 * A titled block is a `figure` captioned by its title. The title names the
 * sample — "CSS", `styles.css`, "Before" — rather than starting a section, so
 * it is a caption and not a heading: an `h3` would enter the document outline
 * on every titled sample. The caption comes first, ahead of every variant, so
 * there is one of it however many layouts the block has.
 */
function wrap(children: Child[], title: string | undefined): Child {
  if (title === undefined) {
    return {
      type: 'codeBlock',
      data: { hName: 'div', hProperties: { class: 'code-block' } },
      children,
    };
  }

  return {
    type: 'codeBlock',
    data: { hName: 'figure', hProperties: { class: 'code-block' } },
    children: [
      {
        type: 'codeTitle',
        data: { hName: 'figcaption' },
        children: [{ type: 'text', value: title }],
      },
      ...children,
    ],
  };
}

const NO_FORMAT = /(?:^|\s)no-format(?=\s|$)/;
const WIDTH = /(?:^|\s)width=(\d+)(?=\s|$)/;
/* Either quote, so a title can contain the other one. */
const TITLE = /(?:^|\s)title=(?:"([^"]*)"|'([^']*)')(?=\s|$)/;

/**
 * The fence's language and meta string, with the authoring escape hatches
 * read out of the latter:
 *
 * - `no-format` — ship exactly what the author wrote.
 * - `width=80` — one variant at a fixed width, for a sample whose point is a
 *   particular line layout.
 * - `title="CSS"` — a caption above the code. Single quotes work too, for a
 *   title containing a double one. An empty title is no title.
 *
 * All three are stripped from the meta this returns, so a Shiki transformer never
 * sees a directive that was already acted on. Anything else in the meta
 * string is passed through untouched.
 */
function parseFence(node: Readonly<Code>): {
  lang: string | undefined;
  meta: string | undefined;
  noFormat: boolean;
  title: string | undefined;
  width: number | undefined;
} {
  const raw = node.meta ?? '';
  const width = WIDTH.exec(raw)?.[1];
  const titleMatch = TITLE.exec(raw);
  const title = (titleMatch?.[1] ?? titleMatch?.[2] ?? '').trim();
  const stripped = raw
    .replace(NO_FORMAT, '')
    .replace(WIDTH, '')
    .replace(TITLE, '')
    .trim();

  return {
    lang: node.lang ?? undefined,
    meta: stripped === '' ? undefined : stripped,
    noFormat: NO_FORMAT.test(raw),
    title: title === '' ? undefined : title,
    width: width === undefined ? undefined : Number(width),
  };
}
