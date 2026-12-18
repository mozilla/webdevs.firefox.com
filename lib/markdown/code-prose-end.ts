import type { ShikiTransformer } from 'shiki';

/**
 * Marks every highlighted `pre` as `prose-end`, so the prose stylesheet's
 * scopes stop at the code: inline code's background and padding, link
 * underlines and every other prose rule stay out of a code block without
 * either scope having to name it.
 *
 * The `pre` rather than the `.code-block` around it, because a scope's limit
 * is itself out of scope. The wrapper stays in, so `prose.css` still spaces
 * the block among its siblings and pulls a top-level one out of the column,
 * as it does every other block. What is inside the wrapper is styled by
 * `src/styles/code-block.css`, outside the scopes.
 *
 * A Shiki transformer because the `pre` doesn't exist yet when the
 * code-widths plugin runs: a single-variant block's only child is the fence,
 * which Shiki turns into the `pre` afterwards. Every fenced block goes through
 * Shiki, whether it reflows, opted out, or has no parser, so this reaches all
 * of them.
 */
export function transformerCodeProseEnd(): ShikiTransformer {
  return {
    name: 'code-prose-end',
    pre(node) {
      // Shiki passes its transformer context as `this`; it's the documented way in.
      // eslint-disable-next-line unicorn/no-this-outside-of-class
      this.addClassToHast(node, 'prose-end');
    },
  };
}
