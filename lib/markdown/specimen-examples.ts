/**
 * Renders each example on a prose specimen page twice: once as content, then
 * as the MDX source that produced it.
 *
 * A specimen writes an example as a fence marked `example`:
 *
 * `````mdx
 * ````mdx example
 * <Note type="warning">Text, lists, links — any markdown.</Note>
 * ````
 * `````
 *
 * and this expands it, before MDX compiles the file, into the fence's
 * contents followed by a code block holding the same text:
 *
 * `````mdx
 * <Note type="warning">Text, lists, links — any markdown.</Note>
 *
 * ````mdx no-format
 * <Note type="warning">Text, lists, links — any markdown.</Note>
 * ````
 * `````
 *
 * ## Why a text transform
 *
 * Because the copy that renders and the copy that is shown are then the same
 * characters, and both go through the real pipeline — the rendered one is
 * parsed exactly as an author's markdown would be, `satteri` plugins and
 * component mapping included. Writing the source out by hand under each
 * example would let the two drift, which on a page whose job is to show what
 * markup produces what is the one failure that matters. And an mdast plugin
 * could not do it: the example has to be parsed as MDX in the file's own
 * scope, so it can use the components the file imports, and by the time a
 * plugin sees the tree the fence is an opaque string.
 *
 * The shown copy is `no-format`, so it is what the author wrote rather than
 * Prettier's reflow of it at each width tier — the point is to show markup to
 * copy, and Prettier's MDX printer has opinions of its own about it.
 *
 * ## Limits
 *
 * - Only a fence at the start of a line is expanded. An indented one is left
 *   alone, so an `example` inside a list item stays a plain code block.
 * - The fence has to be longer than any fence inside it, as in any markdown,
 *   so an example containing a code block is written with four backticks.
 * - Expanding shifts every later line, so an MDX error in a specimen is
 *   reported at a line number past the real one. Only the specimens are
 *   transformed, which is where that cost is acceptable.
 */

/** An opening fence: backticks or tildes, `mdx`, then `example` and nothing
    else, so `example` cannot be mistaken for part of another meta string. */
const OPEN = /^(`{3,}|~{3,})mdx[ \t]+example[ \t]*$/;

/** Expands every `mdx example` fence in an MDX source. Pure, for testing. */
export function expandExamples(source: string): string {
  const lines = source.split('\n');
  const out: string[] = [];

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index] ?? '';
    const fence = OPEN.exec(line)?.[1];

    if (fence === undefined) {
      out.push(line);
      continue;
    }

    /* A closing fence is the same character, at least as long, with nothing
       after it but whitespace. */
    const isClose = (candidate: string): boolean => {
      const trimmed = candidate.trimEnd();
      return (
        trimmed.length >= fence.length &&
        trimmed.replaceAll(fence.charAt(0), '') === ''
      );
    };
    const end = lines.findIndex((l, i) => i > index && isClose(l));

    if (end === -1) {
      throw new Error(
        `specimen-examples: the \`mdx example\` fence on line ${String(index + 1)} is never closed`,
      );
    }

    const body = lines.slice(index + 1, end);
    out.push(...body, '', `${fence}mdx no-format`, ...body, fence);
    index = end;
  }

  return out.join('\n');
}

/** The specimens' MDX, and nothing else: the syntax is a test-page device,
    and the line shift it causes is not one to impose on articles. */
const isSpecimen = (id: string): boolean => {
  const path = id.split('?', 1)[0] ?? '';
  return path.includes('/src/pages/_test/') && path.endsWith('.mdx');
};

/* No declared return type, as with `proseComponents`: Vite is Astro's
   dependency rather than this repo's, and `astro.config.ts` checks the shape
   where it assigns this into `vite.plugins`. */
export const specimenExamples = () => ({
  name: 'specimen-examples',
  /* Ahead of `@astrojs/mdx`, which has to see the expanded source. */
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    if (!isSpecimen(id)) return;
    return expandExamples(code);
  },
});
