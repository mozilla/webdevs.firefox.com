# The markdown pipeline

How authored MDX becomes styled prose: the component mapping, the plugins that normalize markup, and the code-block treatment. `src/styles/prose.css` and `src/styles/code-block.css` are the stylesheets on the other end of all of it, so read this before changing them too. Every file here carries its full rationale in its doc comment; this is what binds from outside them.

Adding, changing or removing anything an author can write means updating `docs/prose-components.md` in the same change.

## Prose

`prose.css` styles long-form content, scoped with `@scope (.prose) to (.prose-end)` so a component can opt out of the prose rules and back in. It keeps what has no component — headings, lists, tables, code, definition lists — plus the margins that run _between_ blocks, including a blockquote's own outer margin. Appearance belongs to the component; spacing between siblings belongs to the stylesheet that can see both.

**Inline content outside the prose takes `.prose-inline` instead.** Links (with their external and MDN markers) and inline code have a scope of their own covering both classes, so they get prose's inline styling without its block margins and type. A post's summary on the blog index uses it, rendered by `src/pages/blog/_inline-markdown.ts`, which allows code, emphasis and strong, and so do the author block's links. Anything else inline that should match prose belongs in that scope too, rather than being copied into a component.

**A construct with a component behind it keeps its styles in that component, not in `prose.css`.** Markdown syntax is mapped onto the component in `prose-components.ts`, so the component is not an alternative to authored markup — it _is_ what authored markup renders as. `Blockquote` works this way: an author writes `>` and gets it.

That mapping is a Vite plugin, which appends a `components` export to every MDX file — `@astrojs/mdx` merges one from the module itself. **So a page renders a bare `<Content />`**, and adding a mapping is one line in `MAPPED_COMPONENTS`, for an `.astro` component as readily as a `.tsx` one. Read that file's doc comment before changing it.

The reason it is not the obvious `<Content components={…} />` at each call site, or a wrapper component sharing one copy of the mapping, is that the wrapper breaks every component an MDX file imports. Before a page streams, Astro collects the components that contribute to `<head>`, which is how an entry's imported components get their styles onto the page. It finds them by construction — instantiating a component calls its slot functions immediately, so a `<Content />` nested in layouts is reached — but a component passed as a _prop_ is an inert value until something renders it, and a wrapper renders it from inside its own body, after the head is out. So `<Wrapper><Content /></Wrapper>` is fine and `<Wrapper {Content} />` is not, and a wrapper whose whole job is to supply `components` can only be the latter. Leaving nothing to pass is what makes the mistake unavailable.

That failure is silent and leaves the markup with none of its rules, in `pnpm dev` as much as in a built page. What makes it easy to misread is that a page importing the same MDX as a plain module is styled correctly either way — there the component is in the page's own module graph and no propagation is involved. The prose specimens render through a content collection for that reason, the same way a release note does, so a propagation failure shows up on them too.

**A component an author calls by name is imported by the MDX file that uses it**, the ordinary way, and `Note` works this way. Only markdown syntax's own components go in `MAPPED_COMPONENTS`: what is listed there is appended to every MDX file, so its CSS reaches every page that renders prose whether or not the page uses it. A blockquote earns that because any prose page can produce one; a `<Note>` does not.

When adding a component to the mapping:

- It must render the element it replaces, so authored markup and an explicit call produce the same thing.
- **Style markdown-generated descendants through `:global()`.** Astro's scope hash lands on the component's root element and never on children that came from markdown, so a bare `& p` compiles to `p[data-astro-cid-…]` and matches nothing. `& :global(p)` compiles to `blockquote[data-astro-cid-…] p`, which is scoped where it needs to be and open where it cannot be.
- Rules in `prose.css` that reached inside the element have to move with it — a `:is(li, blockquote) > :not(:first-child)` cannot see into the subtree any more.

## Normalizing plugins

Two satteri plugins normalize the markup `prose.css` styles. Read the file before changing either:

- `loose-blocks.ts` — forces `spread` on every list, item and description, so an author's blank lines don't decide whether list text is wrapped in a `<p>`. `prose.css` then styles `li > p` and `dd > p` alone.
- `definition-groups.ts` — a **hast** plugin wrapping each term/description group in a `div`, which the HTML spec allows, so `prose.css` can style `dl > div` instead of inferring the grouping from sibling position.

### JSX bypasses the markdown parser

What this leaves for an author to get right, and for a plugin to account for:

- **A list or definition list written as JSX bypasses the markdown parser**, so `looseBlocks` cannot reach it — write the `<p>` in a JSX `li` by hand. `definitionGroups` and `table-scroll.ts` do reach the JSX forms, since they run at hast and visit `mdxJsxFlowElement` as well as `element`.
- **In a `dd` written as JSX, leave the text bare.** MDX wraps multi-line text in a paragraph of its own, which is the one the plugin would have produced; an explicit `<p>` around it nests invalidly.
- **A nested definition list in an imported release note has to be written as JSX.** The importer passes its output through Prettier, which reads nested markdown pairs as a paragraph. Hand-authored MDX is not formatted, so there it is plain markdown indented under its description.

## Code blocks

Every fenced block is run through Prettier at each width in `TIERS`, every distinct result is emitted, and container queries show the widest one that fits — so a sample reads well at both full desktop measure and phone width. Three files, each documenting its own reasoning in full:

- `code-widths/format.ts` — `TIERS`, the language→parser map and `formatVariants`. Pure, and the only part with unit tests (`format.test.ts`).
- `code-widths/plugin.ts` — the satteri mdast plugin that wraps each block and emits the variants. It runs before Astro's Shiki step, which is what lets one block become several without instantiating a highlighter.
- `code-widths/indent-wrap.ts` — a Shiki transformer splitting each line into an indent cell and a content cell, so a line that outruns its tier wraps under its own content instead of back at the gutter. Configured through `markdown.shikiConfig`, because Shiki runs after the mdast plugins.

Before changing any of it, read those doc comments: they cover why the floor is 40, why the variants cost almost nothing compressed, and why the indent wrapping is the safety net under the whole approach.

Three things bind from outside those files:

- **`TIERS` and the `@container` blocks in `code-block.css` are kept in step by hand.** Four blocks is not worth a generator. Getting a tier wrong is not fatal either way — too narrow means more line breaks than necessary, too wide and the indent wrapping catches the overflow.
- **The container query thresholds are in `ch`, and that is exact rather than an analogy.** A size feature queries the container's content box, which `.code-block`'s padding makes exactly the text area, and a font-relative unit resolves against the container's own computed font. So `48ch` means literally "48 code characters fit", the same question `printWidth` answers.
- **Declare the font on the `pre` and `code`, not just on the container.** The UA stylesheet declares `font-family: monospace` on both, and an inherited value loses to any declaration including a UA one, so a family on `.code-block` alone never reaches the text — the block then renders at 0.602em per character while the query measures Inconsolata's 0.5em, making every threshold 20% optimistic and the chosen variant overflow. Inline `code` hits the same UA declaration, which is why `prose.css` states the family there too.

**Every block is wrapped in `.code-block`, variants or not**, so one set of rules owns the block's background, padding and query container however the block was treated. A block that opted out, one whose language has no parser and one that dedupes to a single variant all produce `.code-block > pre`; only a block that genuinely reflows gets `.code-variant` children.

**Every block's `pre` is `prose-end`**, added by the Shiki transformer `code-prose-end.ts`, so no prose rule reaches the code and neither of `prose.css`'s scopes has to name code blocks. It is the `pre` and not the wrapper because a scope's limit is itself out of scope: the wrapper stays prose, so `prose.css` keeps what places a block among its siblings — the margins, the corner radius against the panel, the pull-out at the top level — and everything else, the block's own appearance and all that is inside it, is `code-block.css`, outside the scopes and imported by `prose.css`.

Authoring escape hatches, read off the fence's meta string and stripped from it before Shiki sees them (`docs/prose-components.md` documents them for authors):

- ` ```js no-format ` — ship exactly what the author wrote.
- ` ```js width=80 ` — one variant at a fixed width, for a sample whose point is a particular line layout.
- `// prettier-ignore` works inside a block, and the directive line itself is removed before the block reaches the reader — except under `no-format`, which ships the block verbatim, directive included. That is how a specimen's MDX source can show one.

A ` ```css title="CSS" ` fence gets a caption above the code, read off the meta string the same way. A titled block is a `figure` with the title as its `figcaption`, not a heading, so it stays out of the document outline. It still carries `.code-block`, which is why `prose.css` excludes it from the `text-box` trim it gives every other `figure` — trimming the block would trim its first line of code.

**Don't promise responsive HTML samples**: Prettier's HTML printer barely responds to `printWidth` — it breaks one attribute per line and stops — so those blocks dedupe to a single variant. That costs nothing, but it isn't a feature either.

A block that asked to be formatted and couldn't — an illustrative fragment like `if (foo) {` with no closing brace — ships as authored and logs a `[code-widths]` line naming the file. A burst of those warnings means the language map or the fragment story needs work.

`/test/prose/code/` is the specimen page for all of this. The tiers are chosen by a container query on each block, so narrowing the window walks through them.

### Syntax colors

The colors are `code-theme.ts`, a Shiki theme whose every color is a CSS custom property rather than a hex. Shiki copies a color it does not recognize straight into the span's inline `style`, so one theme covers both schemes: each token resolves through `light-dark()` in `tokens.css` at paint time, the same way the rest of the site does it. The palette is deliberately not Figma's. The design's CSS-only sample specifies too few roles to build on, so the `--color-code-*` tokens are an exception to the rule that token names mirror Figma. Read that file's doc comment before changing a scope. It records the roles, which VS Code habits were and weren't taken, and how scope precedence works.

`css-grammar-patch.ts` injects low-priority rules into the CSS grammar for functions, keyword values, units and at-rule preludes it doesn't recognize. Without it, `sibling-index()` or `light-dark()` comes out unscoped, and the unrecognized `)` derails the rest of the declaration.

**Not yet built:** the CSS grammar's property list is an allowlist older than most of what this site writes about. An unrecognized property still gets the property color, because the theme also colors `meta.property-name`, but that same scope catches a nested bare type selector like `& a`. `code-theme.ts` explains the trade-off.
