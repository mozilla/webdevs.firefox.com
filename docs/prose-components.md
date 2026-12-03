# Prose components

What you can use in an MDX article. Every example is rendered on `/test/prose/` or `/test/code/` when running `pnpm dev`.

Don't hard-wrap: write each paragraph or list item on one line and let your editor wrap it. `pnpm format` unwraps any that are.

## Plain markdown

These are fully styled; just write the markdown.

- Headings, `##` to `######`.
- Paragraphs, **bold**, _italic_ and ~~strikethrough~~.
- Inline `code`, including as link text.
- Links. External links get their marker automatically.
- Bulleted and numbered lists, including nested.
- Tables (see [Tables](#tables)).
- Definition lists (see [Definition lists](#definition-lists)).
- Blockquotes (see [Blockquote](#blockquote)).
- Code blocks (see [Code blocks](#code-blocks)).
- Horizontal rules, `---`.
- Inline HTML with no markdown syntax, such as `<abbr>`, `<kbd>`, `<sub>` and `<sup>`. Write a key combination as `<kbd><kbd>Ctrl</kbd>+<kbd>C</kbd></kbd>`; only the inner keys are drawn.

## HTML inside MDX

- **Leave text bare inside an element or component.** Text on its own line inside an element becomes a paragraph on its own, so a `<p>` of yours would nest inside it, which is invalid.

## Tables

A markdown table scrolls sideways if it is too wide. Write HTML instead when you need:

- A `<caption>`, which is shown below the table in smaller text.
- Row headers, as `<th scope="row">`.
- Block content in a cell, such as a list or several paragraphs.

An HTML table scrolls the same way; don't add a wrapper.

## Definition lists

Write the term, a blank line, then its description starting `: `:

```md
xCoord

: The pixel along the horizontal axis.
```

The blank line is required. Without it, `pnpm format` joins the term and description into one paragraph, because Prettier doesn't know definition lists.

Write the `<dl>` as HTML when a description has several paragraphs or a nested list, a term has several `<dd>`s, or several `<dt>`s share one. Prettier mangles the markdown forms of these. You don't need a `<div>` around each group; it is added for you.

```mdx
<dl>
  <dt>setTimeout</dt>
  <dt>clearTimeout</dt>
  <dd>A pair of terms that share a single description.</dd>
</dl>
```

## Blockquote

Write a normal markdown quote. No import needed.

```md
> The quotation.
```

To add an attribution, import the component and call it directly:

```mdx
import Blockquote from '~/components/Blockquote';

<Blockquote>
  The quotation.

  <Fragment slot="name">Name Lastname</Fragment>
  <Fragment slot="role">Position or Title</Fragment>
</Blockquote>
```

Leave the quote text bare; don't wrap it in `<p>`.

## Note

A panel with a heading. `type` is `note` (the default), `warning`, `info` or `details`, and sets the heading text; `title` replaces that text with your own. The body is markdown.

`details` makes a collapsible panel that starts closed, with the heading as the button that opens it.

```mdx
import Note from '~/components/Note';

<Note type="warning">Text, lists, links — any markdown.</Note>

<Note type="details" title="How this works">
  Hidden until the reader opens it.
</Note>
```

## Breakout

Lets a figure or video run wider than the text, up to the full width of the article panel. Use it only at the top level of an article, not inside a list or table.

```mdx
import Breakout from '~/components/Breakout';

<Breakout>
  <img src="…" alt="…" />
</Breakout>
```

## Code blocks

A fenced block with a language reflows to fit the reader's screen. Options go after the language:

| Fence                  | Effect                             |
| ---------------------- | ---------------------------------- |
| ` ```css title="CSS" ` | Adds a caption above the code.     |
| ` ```js no-format `    | Ships the code exactly as written. |
| ` ```js width=80 `     | Formats once, at that line length. |

A comment like `// prettier-ignore` inside a block keeps the next statement as written. The comment itself is removed from the output.
