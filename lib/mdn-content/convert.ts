import { expandMacro, expandMacroText, type MacroContext } from './macros.ts';
import { MDN_BASE, type Mdn } from './mdn.ts';
import { parseMacros } from './parse.ts';

/**
 * Converts one MDN page's markdown body to MDX — a release note, or the
 * experimental features page.
 *
 * Line-wise, tracking fenced-code state so nothing inside a fence is touched.
 * No in-scope macro currently sits inside a fence, but the guard is free and
 * keeps future re-runs honest.
 *
 * Every transformation errors rather than guessing: an unknown macro and an
 * unknown alert type both name the file and line.
 */

export interface ConvertOptions {
  mdn: Mdn;
  /** Version → release year, for rewriting in-scope release-note links. */
  years: Map<string, number>;
  /** For error messages. */
  file: string;
}

export interface Converted {
  body: string;
  /** Whether the body uses `<Note>`, so the import can be added. */
  hasNote: boolean;
}

export class ConvertError extends Error {
  constructor(file: string, line: number, message: string) {
    super(`${file}:${line}: ${message}`);
    this.name = 'ConvertError';
  }
}

/**
 * A GitHub alert opener, capturing its indentation: `> [!NOTE]`, or
 * `  > [!NOTE]` where the alert sits inside a list item. Five of the 20
 * in-scope alerts are indented, and dropping the indentation would lift the
 * note out of the item it belongs to.
 */
const ALERT = /^(\s*)>\s*\[!(\w+)\]\s*$/;
/** MDN's definition-list continuation: `  - : definition text`. */
const MDN_DEFINITION = /^(\s*)-\s*:\s+(.*)$/;
/** An MDN doc link in markdown: `](/en-US/docs/…)`. */
const DOC_LINK = /\]\((\/en-US\/docs\/[^)\s]+)\)/g;
/** A release-note doc path, capturing version and anchor. */
const RELEASE_NOTE_PATH =
  /^\/en-US\/docs\/Mozilla\/Firefox\/Releases\/(\d+(?:\.\d+)?)(?:\/([^#]+))?(#.*)?$/i;
/** The experimental features page, capturing its anchor. */
const EXPERIMENTAL_FEATURES_PATH =
  /^\/en-US\/docs\/Mozilla\/Firefox\/Experimental_features\/?(#.*)?$/i;
/** A same-page link in markdown: `](#anchor)`. */
const ANCHOR_LINK = /\]\((#[^)\s]+)\)/g;

/**
 * Rewrites an MDN heading anchor as the id this site gives the same heading.
 *
 * MDN's slugger joins words with `_` (`#removed_interfaces`), while the
 * site's headings get GitHub-style ids joined with `-`
 * (`#removed-interfaces`). Both drop the same punctuation and keep hyphens,
 * so swapping the separator is the whole difference for the headings these
 * pages link to. Without it, every local anchor link lands at the top of the
 * page instead of the section.
 */
export function localAnchor(anchor: string): string {
  return anchor.toLowerCase().replaceAll('_', '-');
}

export function convertBody(body: string, options: ConvertOptions): Converted {
  const { mdn, file } = options;
  const lines = body.split('\n');
  const out: string[] = [];
  let isInFence = false;
  let fenceMarker = '';
  let hasNote = false;

  /**
   * Rewrites a resolved MDN doc URL for output. Pages this site imports —
   * in-scope release notes and the experimental features page — become local
   * paths; everything else becomes an absolute MDN URL.
   */
  const linkUrl = (documentUrl: string): string => {
    const resolved = mdn.resolve(documentUrl);
    const release = RELEASE_NOTE_PATH.exec(resolved);
    if (release !== null) {
      const [, version = '', subPage, anchor = ''] = release;
      const year = options.years.get(version);
      // Out-of-scope versions stay on MDN — there is no local page to link to.
      if (year !== undefined) {
        const sub = subPage === undefined ? '' : `${subPage.toLowerCase()}/`;
        return `/release-notes/${year}/${version}/${sub}${localAnchor(anchor)}`;
      }
    }
    const experimental = EXPERIMENTAL_FEATURES_PATH.exec(resolved);
    return experimental === null
      ? MDN_BASE + resolved
      : `/experiments/${localAnchor(experimental[1] ?? '')}`;
  };

  const context: MacroContext = { mdn, linkUrl };

  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    let line = lines[index] ?? '';

    // Fence tracking comes first, and compares against the opening marker so
    // a shorter run inside a longer fence doesn't close it.
    const fence = /^\s*(`{3,}|~{3,})/.exec(line);
    const marker = fence?.[1];
    if (marker !== undefined) {
      if (isInFence) {
        if (
          marker[0] === fenceMarker[0] &&
          marker.length >= fenceMarker.length
        ) {
          isInFence = false;
          fenceMarker = '';
        }
      } else {
        isInFence = true;
        fenceMarker = marker;
      }
      out.push(line);
      continue;
    }
    if (isInFence) {
      out.push(line);
      continue;
    }

    // Alerts. Only `[!NOTE]` occurs in scope; anything else is an upstream
    // change worth looking at rather than silently downgrading.
    const alert = ALERT.exec(line);
    if (alert !== null) {
      const indent = alert[1] ?? '';
      const kind = (alert[2] ?? '').toUpperCase();
      if (kind !== 'NOTE' && kind !== 'WARNING') {
        throw new ConvertError(
          file,
          lineNumber,
          `unsupported alert type [!${kind}] — only [!NOTE] and [!WARNING] have a component`,
        );
      }
      hasNote = true;
      const open = kind === 'WARNING' ? '<Note type="warning">' : '<Note>';

      // The alert body is the blockquote lines that follow, at the same
      // indentation. Consume them here and advance the outer index past them.
      const quoted = new RegExp(String.raw`^${indent}>\s?`);
      const content: string[] = [];
      let cursor = index + 1;
      while (quoted.test(lines[cursor] ?? '')) {
        content.push((lines[cursor] ?? '').replace(quoted, ''));
        cursor += 1;
      }
      index = cursor - 1;

      out.push(`${indent}${open}`);
      for (const [offset, text] of content.entries()) {
        const converted = convertInline(
          text,
          context,
          file,
          lineNumber + offset + 1,
        );
        out.push(text === '' ? '' : `${indent}  ${converted}`);
      }
      out.push(`${indent}</Note>`);
      continue;
    }

    // Definition lists: MDN's `- Term` / `  - : Definition` becomes pandoc's
    // `Term` / `: Definition`, which is what Sätteri's `definitionList`
    // feature implements.
    const definition = MDN_DEFINITION.exec(line);
    if (definition) {
      const termIndex = out.length - 1;
      const term = out.at(-1);
      if (term !== undefined) {
        // Unwrap the term from its list item, now that it isn't one.
        out[termIndex] = term.replace(/^(\s*)-\s+/, '');
        // Pandoc form needs a blank line between pairs. Without it the next
        // term is read as a continuation of this definition, and both pairs
        // collapse into a single `<dt>`/`<dd>`. Any non-blank line counts,
        // not just a `: ` one: MDN writes a sentence per line, so the line
        // before a term is often the last line of a longer description.
        if (termIndex > 0 && (out[termIndex - 1] ?? '').trim() !== '') {
          out.splice(termIndex, 0, '');
        }
      }
      // A blank line between the term and its definition too, but only for
      // Prettier's sake: it has no definition lists, and would join a term
      // and the `:` line after it into one paragraph. `writePage` removes it
      // again once the page is formatted.
      out.push('');
      line = `: ${definition[2] ?? ''}`;
    }

    // A `<!--` with no `-->` after it on the same line opens a comment that
    // spans lines. MDX has no HTML comments at all, so the whole block has to
    // become one `{/* … */}`; swapping the delimiters line by line would put
    // the opener and closer in separate expressions and fail to compile.
    const opener = line.indexOf('<!--');
    if (opener !== -1 && !line.includes('-->', opener)) {
      const block = [line];
      let cursor = index + 1;
      while (cursor < lines.length && !(lines[cursor] ?? '').includes('-->')) {
        block.push(lines[cursor] ?? '');
        cursor += 1;
      }
      if (cursor >= lines.length) {
        throw new ConvertError(file, lineNumber, 'unterminated HTML comment');
      }
      block.push(lines[cursor] ?? '');
      index = cursor;
      out.push(toMdxComment(block.join('\n'), file, lineNumber));
      continue;
    }

    // HTML comments: MDX reads `<!--` as a JSX tag and fails. Converting
    // rather than stripping keeps re-run diffs meaningful when an author
    // uncomments a heading upstream.
    //
    // After the inline pass, not before it: the `{` and `}` this writes are
    // MDX syntax, and `escapeBraces` cannot tell them from a brace in the
    // prose it is there to escape. `escapeBareAngles` leaves the `<!--`
    // alone either way, since a `<` followed by `!` can open a tag.
    out.push(
      toMdxComment(
        convertInline(line, context, file, lineNumber),
        file,
        lineNumber,
      ),
    );
  }

  return { body: out.join('\n'), hasNote };
}

/**
 * Rewrites every `<!-- … -->` in a chunk of source as `{/* … *\/}`, MDX's
 * only comment form. The chunk is one line, or the whole of a comment that
 * spans lines.
 *
 * A `*\/` in the comment's own text would close the expression early and
 * can't be represented, so it stops the run rather than emitting a file that
 * won't compile. Nothing upstream contains one today.
 */
function toMdxComment(source: string, file: string, line: number): string {
  return source.replaceAll(/<!--([\s\S]*?)-->/g, (_, inner: string) => {
    if (inner.includes('*/')) {
      throw new ConvertError(file, line, 'HTML comment contains `*/`');
    }
    return `{/*${inner}*/}`;
  });
}

/**
 * Backslash-escapes a `<` that MDX would read as the start of a JSX tag and
 * then fail on, as in `(+, =, <, etc.)` and `Escape < and > in attributes`.
 *
 * Markdown prose is allowed a bare `<`; MDX is not, and the error it gives
 * ("Unexpected character after `<`") points at the line rather than the
 * construct. Only a `<` that can't legally open a tag is escaped, so real
 * elements — the 21 in-scope uses of `<code>`, `<kbd>` and `<sup>`, plus the
 * `<Note>` this converter emits — are left alone.
 *
 * Code spans are skipped: inside backticks a `<` is already literal, and
 * escaping there would put the backslash on the page.
 */
/**
 * Applies `transform` to a line's prose, leaving its code spans alone.
 *
 * Called again after macro expansion as well as before it, because a macro
 * emits backticks of its own: `WebExtAPIRef` code-wraps its text by default,
 * so `windows.update(windowId, { focused: true })` is a code span that did
 * not exist when the line was first split. Escaping its braces would put the
 * backslashes on the page, since a backslash inside a code span is literal.
 */
function outsideCodeSpans(
  line: string,
  transform: (prose: string) => string,
): string {
  return (
    line
      .split(/(`+[^`]*`+)/)
      // Odd indices are the captured code spans.
      .map((part, index) => (index % 2 === 1 ? part : transform(part)))
      .join('')
  );
}

function escapeBareAngles(line: string): string {
  return outsideCodeSpans(line, (prose) =>
    prose.replaceAll(/<(?![A-Za-z/!])/g, String.raw`\<`),
  );
}

/**
 * Expands macros and rewrites doc links within one line.
 *
 * Everything here is applied to the line's prose only — code spans are split
 * out first and passed through untouched. Inside backticks the text is
 * already literal, so a macro there is being *shown*, not called: expanding
 * `` `{{cssxref("justify-content")}}: space-evenly` `` would nest a
 * markdown link inside a code span and render as its own source.
 */
function convertInline(
  line: string,
  context: MacroContext,
  file: string,
  lineNumber: number,
): string {
  return (
    line
      .split(/(`+[^`]*`+)/)
      // Odd indices are the captured code spans.
      .map((part, index) =>
        index % 2 === 1
          ? expandMacros(part, context, file, lineNumber, true)
          : convertProse(part, context, file, lineNumber),
      )
      .join('')
  );
}

/** One line's worth of prose, with no code span in it. */
function convertProse(
  prose: string,
  context: MacroContext,
  file: string,
  lineNumber: number,
): string {
  const expanded = expandMacros(prose, context, file, lineNumber);

  // Prose links to MDN. Macro output is already absolute, so this only sees
  // links that were authored as doc paths.
  const linked = expanded
    .replaceAll(DOC_LINK, (_, url: string) => `](${context.linkUrl(url)})`)
    .replaceAll(
      ANCHOR_LINK,
      (_, anchor: string) => `](${localAnchor(anchor)})`,
    );

  return escapeBraces(escapeAutolinks(escapeBareAngles(linked)));
}

/**
 * Rewrites a bare `<https://…>` autolink as an explicit markdown link.
 *
 * Markdown's autolink is valid MDX syntax in principle, but MDX reads the
 * `<` as opening a JSX tag and fails on the `:` before it ever gets there —
 * the error even suggests `[text](url)`, which is what this writes.
 */
function escapeAutolinks(line: string): string {
  return outsideCodeSpans(line, (prose) =>
    prose.replaceAll(
      /<((?:https?|ftp|mailto):[^>\s]+)>/g,
      (_, url: string) => `[${url}](${url})`,
    ),
  );
}

/**
 * Backslash-escapes a brace, which MDX would otherwise read as opening an
 * expression — `{key: value}` in prose is a JavaScript object to MDX, and
 * `the { } button` an empty one.
 *
 * Macros are long gone by the time this runs, and code spans never reach it,
 * so every brace left is literal text.
 */
function escapeBraces(line: string): string {
  return outsideCodeSpans(line, (prose) =>
    prose.replaceAll(/[{}]/g, (brace) => `\\${brace}`),
  );
}

function expandMacros(
  line: string,
  context: MacroContext,
  file: string,
  lineNumber: number,
  /** Whether `line` is a code span, so a macro expands to bare text. */
  isCode = false,
): string {
  const macros = parseMacros(line);
  if (macros.length === 0) return line;

  // Right to left, so earlier offsets stay valid as the string is spliced.
  let result = line;
  for (const macro of macros.toReversed()) {
    let markdown: string;
    try {
      markdown = isCode
        ? expandMacroText(macro, context)
        : expandMacro(macro, context).markdown;
    } catch (error) {
      throw new ConvertError(
        file,
        lineNumber,
        error instanceof Error ? error.message : String(error),
      );
    }
    result = result.slice(0, macro.start) + markdown + result.slice(macro.end);
  }
  return result;
}
