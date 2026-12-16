import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import * as prettier from 'prettier';

/**
 * Writes one converted MDN page as MDX, the same way for every import.
 */

export interface Page {
  /** The `pnpm run` script that generates it, named in the header comment. */
  command: string;
  /** The source's path below `files/en-us`, named in the header comment. */
  source: string;
  /** Carried into frontmatter when set. */
  title?: string | undefined;
  /** The converted body, from `convertBody`. */
  body: string;
  /** Whether the body uses `<Note>`, so the import can be added. */
  hasNote: boolean;
}

/**
 * Formats a page the way the committed copies are, which is what keeps a
 * re-run's diff to content rather than formatting noise. Above all it
 * unwraps paragraphs: MDN writes one sentence per line, and this repo wants
 * one line per paragraph (see "Writing" in `CLAUDE.md`).
 *
 * Through the API rather than the CLI, because `.prettierignore` excludes
 * every `.mdx` — Prettier's MDX parser predates MDX 2 and breaks valid MDX 3
 * that authors write — and the CLI would honor that and format nothing. The
 * API formats what it is given. Generated pages are the one MDX it is safe
 * for: the converter's output is a narrow, known shape, and the build
 * compiles every page, so a page Prettier broke would fail it.
 */
async function format(source: string, file: string): Promise<string> {
  const options = await prettier.resolveConfig(file);
  const run = (text: string): Promise<string> =>
    prettier.format(text, { ...options, filepath: file });

  const { source: sheltered, blocks } = shelterNestedBlocks(source);
  const formattedBlocks = await Promise.all(
    blocks.map(async ({ lines, isLoose }) => {
      const formatted = await run(lines.join('\n'));
      return { lines: formatted.trimEnd().split('\n'), isLoose };
    }),
  );
  return tightenDefinitions(
    restoreNestedBlocks(await run(sheltered), formattedBlocks),
  );
}

/** A description's nested content, held back from Prettier. */
interface NestedBlock {
  /** Dedented to column 0. */
  lines: string[];
  /** Whether a blank line separated it from the description's paragraph. */
  isLoose: boolean;
}

/**
 * Marks the paragraph a nested block is restored after. A bare word, so
 * Prettier carries it along wherever it moves the paragraph's text.
 */
const BLOCK_MARKER = 'MDNCONTENTNESTEDBLOCK';
const BLOCK_MARKER_PATTERN = new RegExp(String.raw` ${BLOCK_MARKER}(\d+)$`);

/** A continuation line that opens a block rather than continuing a paragraph. */
const BLOCK_START = /^(?:[-*+]\s|\d+[.)]\s|`{3,}|~{3,}|>|\|)/;

/**
 * Takes each description's nested content — a list, fence, quote or further
 * paragraph indented under a `: ` line — out of the source, leaving a marker
 * at the end of the description's own paragraph.
 *
 * Prettier has no definition lists, so it reads the `: ` line as an ordinary
 * paragraph, and an indented list under it as lazy continuation lines of that
 * paragraph. `proseWrap: "never"` then joins them, giving `Permitted values
 * are: - \`0\`: Permissive. - \`1\`: …` on one line. Formatted on its own, the
 * block is just a list, which Prettier handles.
 *
 * Indented lines before the first block are left in place: MDN writes a
 * sentence per line, so those are the rest of the description's paragraph,
 * and joining them is exactly what Prettier is there for.
 */
function shelterNestedBlocks(source: string): {
  source: string;
  blocks: NestedBlock[];
} {
  const lines = source.split('\n');
  const out: string[] = [];
  const blocks: NestedBlock[] = [];
  let fence: string | undefined;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';

    const fenceMatch = /^(`{3,}|~{3,})/.exec(line);
    if (fenceMatch?.[1] !== undefined) {
      const marker = fenceMatch[1];
      if (fence === undefined) fence = marker;
      else if (marker[0] === fence[0] && marker.length >= fence.length) {
        fence = undefined;
      }
    }
    if (fence !== undefined || !line.startsWith(': ')) {
      out.push(line);
      continue;
    }

    const end = continuationEnd(lines, index + 1);
    const continuation = lines.slice(index + 1, end);
    index = end - 1;

    const start = continuation.findIndex(
      (text) => text.trim() === '' || BLOCK_START.test(text.trimStart()),
    );
    if (start === -1) {
      out.push(line, ...continuation);
      continue;
    }

    const paragraph = [line, ...continuation.slice(0, start)];
    const last = paragraph.length - 1;
    paragraph[last] =
      `${paragraph[last] ?? ''} ${BLOCK_MARKER}${blocks.length}`;
    out.push(...paragraph);

    const rest = continuation.slice(start);
    const firstContent = rest.findIndex((text) => text.trim() !== '');
    const content = rest.slice(firstContent);
    const indent = Math.min(
      ...content
        .filter((text) => text.trim() !== '')
        .map((text) => /^\s*/.exec(text)?.[0].length ?? 0),
    );
    blocks.push({
      lines: content.map((text) => text.slice(indent)),
      isLoose: firstContent > 0,
    });
  }

  return { source: out.join('\n'), blocks };
}

function isIndented(line: string | undefined): boolean {
  return line !== undefined && /^\s+\S/.test(line);
}

/**
 * Where a description's continuation ends, given the line after its `: `
 * line: past every indented line, and every run of blank lines that has
 * another indented line after it.
 */
function continuationEnd(lines: string[], from: number): number {
  let end = from;
  for (;;) {
    if (isIndented(lines[end])) {
      end += 1;
      continue;
    }
    let after = end;
    while (lines[after]?.trim() === '') after += 1;
    if (after === end || !isIndented(lines[after])) return end;
    end = after;
  }
}

/**
 * Puts each block `shelterNestedBlocks` took out back after its marker,
 * indented two spaces, which is where Sätteri reads it as part of the
 * description.
 */
function restoreNestedBlocks(source: string, blocks: NestedBlock[]): string {
  const out: string[] = [];
  for (const line of source.split('\n')) {
    const match = BLOCK_MARKER_PATTERN.exec(line);
    const block = match ? blocks[Number(match[1])] : undefined;
    if (match === null || block === undefined) {
      out.push(line);
      continue;
    }
    out.push(
      line.slice(0, match.index),
      ...(block.isLoose ? [''] : []),
      ...block.lines.map((text) => (text === '' ? '' : `  ${text}`)),
    );
  }
  return out.join('\n');
}

/**
 * Removes the blank line between each term and its description, which is the
 * preferred authored form.
 *
 * `convertBody` has to emit that blank line, because Prettier has no
 * definition lists: with `proseWrap: "never"` it reads a term and the `: `
 * line under it as one paragraph and joins them into `Term : Description`.
 * Kept apart through formatting, each survives as a block of its own, and the
 * blank line can come out afterwards. Sätteri reads the pair the same either
 * way.
 *
 * A blank line is dropped only where a non-blank line is followed by a blank
 * line and then a `: ` line at the term's own indentation, outside code
 * fences. The line before can't itself be a description, so the blank line
 * that separates one pair from the next is left alone.
 */
function tightenDefinitions(source: string): string {
  const lines = source.split('\n');
  const out: string[] = [];
  let fence: string | undefined;

  for (const [index, line] of lines.entries()) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch?.[1] !== undefined) {
      const marker = fenceMatch[1];
      if (fence === undefined) fence = marker;
      else if (marker[0] === fence[0] && marker.length >= fence.length) {
        fence = undefined;
      }
    }

    if (fence === undefined && line === '' && index > 0) {
      const term = lines[index - 1] ?? '';
      const next = lines[index + 1] ?? '';
      const indent = /^\s*/.exec(term)?.[0] ?? '';
      if (
        term.trim() !== '' &&
        !term.trimStart().startsWith(': ') &&
        next.startsWith(`${indent}: `)
      ) {
        continue;
      }
    }

    out.push(line);
  }

  return out.join('\n');
}

/**
 * Copies a page's co-located assets next to the MDX.
 *
 * Markdown references them by bare filename, and Astro resolves a relative
 * image against the file that used it, so the two have to travel together.
 * There is exactly one today — `iccsample.jpg`, in the Firefox 3.5 ICC page.
 */
function copyAssets(sourceDirectory: string, directory: string): void {
  const entries = readdirSync(sourceDirectory, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || entry.name.endsWith('.md')) continue;
    copyFileSync(
      path.join(sourceDirectory, entry.name),
      path.join(directory, entry.name),
    );
  }
}

/**
 * Writes `page` to `directory/index.mdx`, with whatever else sits beside its
 * source in `sourceDirectory`.
 */
export async function writePage(
  page: Page,
  directory: string,
  sourceDirectory: string,
): Promise<void> {
  const frontmatter =
    page.title === undefined
      ? []
      : ['---', `title: ${JSON.stringify(page.title)}`, '---', ''];

  const imports = page.hasNote
    ? ["import Note from '~/components/Note';", '']
    : [];

  const out = [
    ...frontmatter,
    `{/* Generated by \`pnpm run ${page.command}\` from mdn/content. */}`,
    `{/* Source: files/en-us/${page.source} — edit there, not here. */}`,
    '',
    ...imports,
    page.body.replace(/^\n+/, ''),
  ].join('\n');

  const target = path.join(directory, 'index.mdx');
  mkdirSync(directory, { recursive: true });
  writeFileSync(target, await format(`${out.trimEnd()}\n`, target));
  copyAssets(sourceDirectory, directory);
}
