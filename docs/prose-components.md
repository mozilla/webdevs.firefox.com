# Prose components

What you can use in an MDX article. Every example is rendered on a specimen page under `/test/prose/`, which lists them, when running `pnpm dev`.

Don't hard-wrap: write each paragraph or list item on one line and let your editor wrap it. `pnpm format` unwraps any that are.

## Plain markdown

These are fully styled; just write the markdown.

- Headings, `##` to `######`.
- Paragraphs, **bold**, _italic_ and ~~strikethrough~~.
- Inline `code`, including as link text.
- Links. External links get their marker automatically.
- Bulleted and numbered lists, including nested.
- Images (see [Images](#images)).
- Tables (see [Tables](#tables)).
- Definition lists (see [Definition lists](#definition-lists)).
- Blockquotes (see [Blockquote](#blockquote)).
- Code blocks (see [Code blocks](#code-blocks)).
- Horizontal rules, `---`.
- Inline HTML with no markdown syntax, such as `<abbr>`, `<kbd>`, `<sub>` and `<sup>`. Write a key combination as `<kbd><kbd>Ctrl</kbd>+<kbd>C</kbd></kbd>`; only the inner keys are drawn.

## HTML inside MDX

- **Leave text bare inside an element or component.** Text on its own line inside an element becomes a paragraph on its own, so a `<p>` of yours would nest inside it, which is invalid.

## Images

Write `![Alt text](./path/to/image.avif)`, with the path relative to the MDX file. It is shown at half the file's pixel width and height, so it stays sharp on high-density screens. Make every image twice the size it should display. The text column is 696px wide, so a 1392px-wide image fills it at any screen size.

Use AVIF in almost all cases. [Squoosh](https://squoosh.app/) will compress it, and quality 50 is usually enough. Go lower if the image still looks right.

To add a caption, wrap the image in a `<figure>` and put a `<figcaption>` after it, with a blank line between them:

```mdx
<figure>
  ![A fox, close up](./_imgs/fox.avif)

  <figcaption>The caption.</figcaption>
</figure>
```

An image or code block that reaches the sides of the article's card loses its rounded corners automatically, as one in a `<Breakout>` does.

### Writing the `<img>` yourself

When the markdown form doesn't fit, such as when you need `srcset` or `<picture>`, import the file and write the element. It renders exactly as written: nothing halves its size. Wrap it in a `<p>` so it gets the same spacing as a markdown image:

```mdx
import fox from './_imgs/fox.avif';

<p>
  <img
    src={fox.src}
    width={fox.width / 2}
    height={fox.height / 2}
    loading="lazy"
    decoding="async"
    alt="…"
  />
</p>
```

An image in a `<Breakout>` displays at many widths, so give it a `srcset` of several sizes, with `sizes="auto"`, which works because it is lazy-loaded. Top-level code in MDX has to be an `export`, and `import.meta.glob` collects a folder of sizes without an import for each:

```mdx
import Breakout from '~/components/Breakout';

export const foxes = Object.values(
  import.meta.glob('./_imgs/fox/*.avif', { eager: true, import: 'default' }),
).sort((a, b) => a.width - b.width);
export const largestFox = foxes.at(-1);

<Breakout>
  <img
    srcset={foxes.map((fox) => `${fox.src} ${fox.width}w`).join(', ')}
    sizes="auto"
    width={largestFox.width / 2}
    height={largestFox.height / 2}
    loading="lazy"
    decoding="async"
    alt="…"
  />
</Breakout>
```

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

Put a blank line between the term and its description, as the imported release notes do.

For more paragraphs or a nested list in a description, indent them two spaces so they line up with the description's text:

<!-- prettier-ignore -->
```md
options

: An object containing the following properties:

  top

  : The number of pixels along the Y axis.
```

Write the `<dl>` as HTML when a term has several `<dd>`s, or several `<dt>`s share one. You don't need a `<div>` around each group; it is added for you.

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

A `<figure>` works inside it too. Its caption starts where the image does, is inset from the card's edge when the image reaches it, and is kept to a readable width.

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

A comment like `// prettier-ignore` inside a block keeps the next statement as written. The comment itself is removed from the output, except in a `no-format` block, which ships exactly as written.
