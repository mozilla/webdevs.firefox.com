# Prose components

What you can use in an MDX article. Every example is rendered on a specimen page under `/test/prose/`, which lists them, when running `pnpm dev`.

For the block at the top of the page, see [Frontmatter](./frontmatter.md).

Don't hard-wrap: write each paragraph or list item on one line and let your editor wrap it. `pnpm format` unwraps any that are.

## Plain markdown

These are fully styled; just write the markdown.

- Headings, `##` to `######`.
- Paragraphs, **bold**, _italic_ and ~~strikethrough~~.
- Inline `code`, including as link text.
- Links. External links get their marker automatically, and links to MDN get the MDN logo instead.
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

### The `Img` component

When the markdown form doesn't do enough, import the file and use `<Img>`. Like a markdown image, it is shown at half its pixel size and lazy-loaded. It needs no `<p>` around it.

```mdx
import Img from '~/components/Img';
import screenshot from './_imgs/screenshot.avif';

<Img src={screenshot} alt="…" noRounding />
```

`noRounding` is for an image whose corners are part of the file, such as a screenshot of a window, so they aren't rounded again. `shadow` adds a drop shadow that follows the image's shape, transparent corners included.

An image in a `<Breakout>` displays at many widths, so supply it at several sizes. Put them in a folder and pass the folder to `src` with `import.meta.glob`. `<Img>` turns them into a `srcset`, and shows the largest at half its size. A multi-size image needs a `sizes`: `"100vw"` in a `<Breakout>`, or `"content"` for an image in the prose column:

```mdx
import Breakout from '~/components/Breakout';
import Img from '~/components/Img';

<Breakout>
  <Img src={import.meta.glob('./_imgs/fox/*.avif')} alt="…" sizes="100vw" />
</Breakout>
```

`darkSrc` gives an image to show when the reader's system is in dark mode, in the same forms as `src`:

```mdx
<Img src={light} darkSrc={dark} alt="…" />
```

`width` and `height` override the halving; give one and the other follows the image's shape. Any other `<img>` attribute is passed through.

### Writing the `<img>` yourself

For anything `<Img>` doesn't cover, such as `<picture>`, write the element. It renders exactly as written: nothing halves its size. Wrap it in a `<p>` so it gets the same spacing as a markdown image, and add `class="no-rounding"` if it shouldn't be rounded:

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

## Tables

A markdown table scrolls sideways if it is too wide. Write HTML instead when you need:

- A `<caption>`, which is shown below the table in smaller text.
- Row headers, as `<th scope="row">`.
- Block content in a cell, such as a list or several paragraphs.

An HTML table scrolls the same way; don't add a wrapper.

## Definition lists

Write the term, then its description on the next line starting `: `:

<!-- prettier-ignore -->
```md
xCoord
: The pixel along the horizontal axis.
```

Put a blank line between one pair and the next.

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

An image in it should be an [`<Img>`](#the-img-component) with several sizes. A `<figure>` works inside it too. Its caption starts where the image does, is inset from the card's edge when the image reaches it, and is kept to a readable width.

```mdx
import Breakout from '~/components/Breakout';
import Img from '~/components/Img';

<Breakout>
  <Img src={import.meta.glob('./_imgs/fox/*.avif')} alt="…" sizes="100vw" />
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
