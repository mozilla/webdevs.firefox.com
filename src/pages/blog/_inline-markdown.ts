import { markdownToMdast } from 'satteri';

/**
 * A post's summary, written as inline markdown — for `code`, *emphasis* and
 * **strong** — and rendered both ways it's needed: HTML for the index row,
 * and plain text for the meta description and the RSS feed.
 *
 * Only those three constructs are accepted, and anything else fails the
 * build rather than rendering as something unintended:
 *
 * - Block content (a second paragraph, a list) would break the row's one-line
 *   `p`.
 * - A link can't be followed: the row's title link covers the whole row.
 * - Raw HTML has no plain-text form, and a bare `<select>` in a sentence was
 *   meant as code anyway.
 *
 * The HTML gets prose's inline styling from a `.prose-inline` class on
 * whatever contains it.
 *
 * The HTML is serialized here rather than by satteri's `markdownToHtml`, so
 * the text and the HTML come from the one tree and can't disagree.
 */
export interface InlineMarkdown {
  text: string;
  html: string;
}

interface Node {
  type: string;
  value?: string;
  children?: Node[];
}

const TAGS: Record<string, string> = { emphasis: 'em', strong: 'strong' };

const escape = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function render(node: Node, source: string): InlineMarkdown {
  if (node.type === 'text') {
    const text = node.value ?? '';
    return { text, html: escape(text) };
  }
  if (node.type === 'inlineCode') {
    const text = node.value ?? '';
    return { text, html: `<code>${escape(text)}</code>` };
  }
  const tag = TAGS[node.type];
  if (tag === undefined) {
    throw new Error(
      `Only inline code, emphasis and strong are allowed in "${source}", which has a \`${node.type}\` node`,
    );
  }
  const inner = renderAll(node.children ?? [], source);
  return { text: inner.text, html: `<${tag}>${inner.html}</${tag}>` };
}

function renderAll(nodes: Node[], source: string): InlineMarkdown {
  const parts = nodes.map((node) => render(node, source));
  return {
    text: parts.map(({ text }) => text).join(''),
    html: parts.map(({ html }) => html).join(''),
  };
}

export function inlineMarkdown(source: string): InlineMarkdown {
  const { children = [] } = markdownToMdast(source) as Node;
  const [paragraph, ...rest] = children;
  if (paragraph?.type !== 'paragraph' || rest.length > 0) {
    throw new Error(`"${source}" must be a single paragraph`);
  }
  return renderAll(paragraph.children ?? [], source);
}
