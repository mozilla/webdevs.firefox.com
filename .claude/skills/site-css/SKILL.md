---
name: site-css
description: This site's CSS rules — grid over flexbox, rem/em and never px, mobile-first min-width media queries, design tokens and light-dark() dark mode, text-box trim, how far to nest, the reset layer and scoped styles. Load before writing, changing or reviewing any CSS in this repo, including src/styles/, Astro <style> blocks and *.module.css files, or before adding a color, spacing or type token.
---

# CSS in webdevs.firefox.com

Only desktop frames (1440px) exist in Figma, so responsive behavior below that is an interpretation rather than a spec. The code block's inline padding holding at 1rem until 30rem is one such interpretation: the design's 2rem either side is a fifth of the text area on a phone.

## Prefer grid over flexbox

Use `display: grid` by default, including for one-dimensional layouts. Grid placement is explicit and doesn't rely on source order, and `grid-template-areas` expresses responsive rearrangement far more legibly than reordering flex items.

**Only use flexbox when items need to wrap**, which grid cannot do — a variable-length list of links is the usual case. When you do reach for flex, leave a comment saying why, as in `.nav-list` and `.legal-list`.

Practical equivalents:

- Row of items → `grid-auto-flow: column` (not `flex-direction: row`)
- Stack → `display: grid` with `gap` (not `flex-direction: column`)
- Push an item to one end → `justify-self: end` (not `margin-left: auto`)
- Fill remaining space → a `1fr` track (not `flex-grow: 1`)
- Keep a stack top-aligned → `align-content: start`, or tracks collapse to fill the container

## Use rem and em, never pixels

No pixel values in CSS. Convert Figma's px numbers at 1rem = 16px, so a 24px gap becomes `1.5rem` and 14px type becomes `0.875rem`. This includes values that look like they should be physical: hairline rules are `0.0625rem`. The layout then scales with the user's font-size preference instead of ignoring it.

The one exception is `.visually-hidden`'s `1px` box. It's invisible, so there is nothing to scale, and it's 1px rather than 0 only because some screen readers skip zero-size content.

Use `em` where the value should track its own element's font size — chiefly `letter-spacing`, so tracking stays proportional as type sizes change.

Media queries use `rem` too (`@media (width >= 60rem)`), which makes breakpoints respond to root font size.

The exception is the `width`/`height` attributes on Astro's `<Image>` and imported SVG components: those are intrinsic asset dimensions, not CSS, and stay unitless numbers. Control the rendered size in CSS.

## Media queries are mobile first

Unconditional rules describe the narrowest layout, and every media query is a min-width one (`width >= 48rem`) adding to it as room appears. Don't write a `width <` query.

The narrow layout is usually the simpler of the two — one column, no sticky positioning, full-bleed — so making it the base means the exceptional case is the one behind a query, and a property whose value is the same at every width is written once. It also keeps the fallback honest: anything that can't evaluate the query, printing included, gets the layout that survives the least space.

A consequence worth expecting: a default that is also the CSS initial value disappears rather than being restated.

Breakpoints are chosen per component, at the width where that component's own layout stops working, rather than from a shared set of device sizes.

## Design tokens

All color, spacing and type values live in `src/styles/tokens.css` as custom properties. Token names mirror the Figma variable names exactly so the two stay reconcilable — don't rename them, and don't hardcode a value that has a token. The numbers in the spacing and type token names are Figma's pixel values, while the values themselves are rem. The `--color-code-*` tokens are the one exception to mirroring Figma; `lib/markdown/AGENTS.md` says why.

Never snap a measured value to the nearest token to make it look tokenized. A positional value gets a literal and a comment. The `figma-shared-design` skill owns the spacing scale itself.

Some tokens are off Figma's spacing scale, `--space-30` among them. A value earns a name when it recurs across components, not merely because it is off-scale — 30 is used in about a dozen places in the editorial designs, so one named value beats a dozen literals each repeating the same comment. Don't inline those back into literals. A genuine one-off still gets a literal and a comment, as with the 38 the blockquote's quote mark hangs by.

Mode-dependent colors use `light-dark()`, with `color-scheme: light dark` set on `:root`. Where a **whole subtree** should look the same in both schemes, prefer pinning its `color-scheme` over a second set of values: the footer is `color-scheme: dark` plus `--color-background-main` and `--color-heading`, read the normal way round, so the scheme is stated once instead of being encoded into every color.

That only works when every color on the element moves together, which is why `--color-purple-fixed` and `--color-white-fixed` remain plain values. A button pairs a fixed purple fill with a mode-dependent label (`--color-heading` on the outlined style) and a mode-dependent disabled state on the same element — one element gets one `color-scheme`, so pinning it would freeze the label to near-black on a dark page.

Never invent a dark-mode value; the `figma-shared-design` skill says where to read them from. Where the design genuinely has no value — Figma's pages show buttons only at rest — derive one from a token with `color-mix()` rather than picking a hex, and check the result: the buttons' hover and pressed fills darken in light mode and lighten in dark, because a darkened fill on the near-black dark page drops to 1.5:1 against it, while lightening past ~16% white puts the white label under 4.5:1.

## Vertical metrics trim

Figma nodes marked `trim-both` / `cap_alphabetic` must get `text-box: trim-both cap alphabetic` in CSS. The design's spacing values assume the font's ascender/descender leading has been removed, so omitting this makes everything sit slightly low with too much vertical space.

Apply it only to nodes that actually carry the flag. In the footer the link items are trimmed but the column headings are not. `text-box` support can be assumed; no `@supports` guard is needed.

## Nest where it aids readability

Use CSS nesting to keep a component's rules together, but not as a way to mirror the DOM. Nest when it removes a repeated selector or moves a rule next to the thing it modifies:

- **States and attribute variants** — `&:hover`, `&:not(:focus-visible)`, `&[aria-current='page']` go inside the base rule. They are never read independently of it.
- **Media query overrides** — put the `@media` block inside the rule it overrides, so a component's responsive behavior reads top to bottom in one place instead of being scattered across breakpoint blocks at the bottom of the file. Keep the breakpoint comment with the block.
- **Descendants tied to one parent** — `.footer { & a { … } }` where the selector only ever means "a link in the footer". Use the explicit `&` rather than a bare `a`, so the selector reads as a nested one at a glance.

Don't nest when it hurts:

- **Don't nest past two levels.** Deep chains make the effective selector hard to reconstruct and raise specificity invisibly.
- **Don't nest siblings.** Rules that merely appear near each other in the markup, like the reset's element selectors, stay flat.
- **Don't nest a component's top-level layout rules into each other** just because the elements are nested in the DOM. `.column-heading` stays a top-level rule; burying it inside `.column` gains nothing and makes it harder to find.

Grouping breakpoints per rule does mean the same `@media` condition is written more than once. That is the intended trade: the duplication is in the condition, which is cheap to read, rather than in the distance between a property and its override.

## Other conventions

- Modern features are welcome and preferred: logical properties, range media queries (`@media (width >= 60rem)`), `color-mix()`, `text-wrap: balance`, `100dvh`, `interpolate-size`.
- The reset lives in a `@layer reset`. Unlayered rules beat layered ones whatever their specificity, so component styles win without juggling — the layer does that work on its own and reset rules need no `:where()`. Outside the layer it is still load-bearing: `:where(h1, h2, h3, h4)` and `:where(p)` in `global.css` are unlayered like component styles, so `:where()` is what keeps them overridable.
- **Alt text is transparent site-wide**, so it doesn't flash up in an image's box while the image loads. An inline script in `Head` adds `.load-failed` to any image that fails to load, and the reset's `img` rule shows that image's alt text again. The script listens in the capture phase, because `error` doesn't bubble, and it's in the head so it's listening before the first image is parsed. Because the reset is layered, a component that sets `color` on an `img` overrides both rules.
- Astro `<style>` blocks are scoped by default — use them for component CSS and keep `global.css` for the reset and shared primitives like `.wrapper`. Preact components have no such thing, so they use a sibling `*.module.css` instead (see `src/components/AGENTS.md`).
- Minified CSS exists only in the built site, and `build.cssTarget` in `astro.config.ts` decides what it becomes. A bug there is invisible in `pnpm dev`, so check a built page when a modern feature misbehaves.

## Prose and code blocks

Before changing `src/styles/prose.css` or `src/styles/code-block.css` — which holds the code-block rules and `@container` tiers — read `lib/markdown/AGENTS.md`. It covers what belongs in `prose.css` versus a component, styling markdown-generated children through `:global()`, and why code-block fonts and container thresholds are set the way they are.
