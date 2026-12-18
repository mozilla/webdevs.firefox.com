import type { ThemeRegistrationRaw } from 'shiki';

/**
 * The Shiki theme.
 *
 * Every color below is a CSS custom property rather than a hex, and that is
 * what lets one theme serve both color schemes. Shiki does not parse the
 * color strings in a theme — it copies them into each span's inline `style` —
 * so the token resolves through `light-dark()` in `tokens.css` at paint time,
 * on whichever scheme is in effect. Shiki's own dual-theme mode would also
 * work, but it writes both palettes into every span and needs a second set of
 * CSS rules to choose between them, which is the job `light-dark()` already
 * does everywhere else on the site.
 *
 * ## Where it comes from
 *
 * The Figma file draws one CSS sample with five hues, which is too few to
 * build on. Most token kinds came out plain, and numbers and function names
 * shared a red that read as an error state. So this theme isn't taken from
 * the design. The roles follow VS Code's default themes, which most readers
 * already know, and the values are tuned to sit on the site's lavender and
 * deep-purple code background. Every value clears 4.5:1 against it.
 *
 * - **comment** (jade) — deliberately not muted, unlike most editor
 *   themes. In a blog post's sample the comments are usually the
 *   explanation, so they should be as easy to read as the code. Jade
 *   rather than VS Code's green, so it stays distinct from strings. Upright
 *   like everything else, because no span in the design is italic.
 * - **keyword** (pink) — words the language defines for control and
 *   declaration: `const`, `return`, `import`, `@media`, `!important`.
 * - **function** (blue) — functions, called or defined, including CSS
 *   functions like `calc()` and `var()`.
 * - **string** (green).
 * - **constant** (orange) — literal values: numbers and their units,
 *   `true` and `null`, CSS keyword values like `auto`, hex colors, regular
 *   expressions and escapes.
 * - **type** (yellow) — what a thing *is*: HTML tags, every part of a CSS
 *   selector, class names, types, JSX components.
 * - **property** (cyan) — the name of a thing being set or read: CSS
 *   properties, object keys, HTML attributes, `a.b`'s `b`.
 * - **variable** (lavender) — CSS custom properties and shell variables.
 *   Custom properties are most of what this site writes about, so they get
 *   their own color rather than borrowing the property color. Plain
 *   JavaScript identifiers stay as text. Coloring every identifier is the
 *   one VS Code habit not taken, because in JavaScript it leaves almost
 *   nothing uncolored, and then nothing stands out.
 * - **punctuation** — a step quieter than the text, so the structure
 *   recedes behind the names.
 *
 * ## CSS coverage
 *
 * The CSS grammar recognizes functions and keyword values from allowlists,
 * so modern CSS used to come out barely highlighted. `css-grammar-patch.ts`
 * fills those gaps, so this theme can assume a function is scoped as one.
 *
 * Property *names* still come from an allowlist: `margin` gets
 * `support.type.property-name`, `position-area` gets only
 * `meta.property-name`. Both get the property color here. The cost is that
 * a *nested* bare type selector picks up the same scope, so `& a { … }`
 * colors the `a` as if it were a property. That is the right way round to
 * be wrong on a site about new CSS. An unrecognized property is certain to
 * appear in a release note, and a nested bare type selector is rarer.
 *
 * ## Scope precedence
 *
 * TextMate resolves a token to the most specific matching selector, counting
 * dot-separated segments, so the exceptions below are expressed by being more
 * specific rather than by their order in this array: `keyword.operator` beats
 * `keyword`, `support.type.property-name` beats `support.type`, and
 * `entity.other.attribute-name.class.css` beats
 * `entity.other.attribute-name`. Adding a rule that is *less* specific than
 * one already here will do nothing, however far down the list it goes.
 */

const text = 'var(--color-code-text)';
const punctuation = 'var(--color-code-punctuation)';
const comment = 'var(--color-code-comment)';
const keyword = 'var(--color-code-keyword)';
const fn = 'var(--color-code-function)';
const string = 'var(--color-code-string)';
const constant = 'var(--color-code-constant)';
const type = 'var(--color-code-type)';
const property = 'var(--color-code-property)';
const variable = 'var(--color-code-variable)';
const deleted = 'var(--color-code-deleted)';

export const codeTheme = {
  name: 'firefox-devs',
  /* Nominal. The palette is mode-dependent at paint time, so neither value is
     true, but Shiki treats the field as required and defaults it to dark. */
  type: 'light',
  fg: text,
  /* The background belongs to `.code-block`, which wraps every block whether
     or not it has variants — see `code-block.css`. */
  bg: 'transparent',
  settings: [
    {
      scope: ['comment', 'punctuation.definition.comment', 'string.comment'],
      settings: { foreground: comment },
    },

    {
      scope: [
        'keyword',
        'storage',
        /* `new`, `typeof`, `of` and the like are words rather than symbols,
           so these escape the operator rule below. */
        'keyword.operator.new',
        'keyword.operator.expression',
        'keyword.operator.logical.css', // `and`, `not` in a media query
        'keyword.other.important',
        'punctuation.definition.keyword', // the `@` of an at-rule
        'variable.language', // this, super
      ],
      settings: { foreground: keyword },
    },

    {
      scope: [
        'entity.name.function',
        'support.function',
        'variable.function',
        'entity.name.command', // the command in a shell line
      ],
      settings: { foreground: fn },
    },

    {
      scope: ['string', 'punctuation.definition.string', 'markup.inline.raw'],
      settings: { foreground: string },
    },

    {
      scope: [
        'constant',
        'support.constant', // CSS `auto`, `stretch`, named colors
        'keyword.other.unit', // the `rem` in `1rem`, welded to its number
        'string.regexp',
        'keyword.operator.quantifier.regexp',
        'keyword.operator.or.regexp',
        'keyword.other.back-reference.regexp',
        'punctuation.definition.group.regexp',
        'punctuation.definition.character-class.regexp',
        'string.regexp punctuation.definition.string', // the slashes
        'string.regexp keyword.other', // the flags
        'punctuation.definition.constant', // the `#` of a hex color
      ],
      settings: { foreground: constant },
    },

    {
      scope: [
        'entity.name.tag', // HTML tag, CSS type selector, `&`
        'entity.name.type',
        'entity.name.class',
        'entity.other.inherited-class',
        'support.class',
        'support.type',
        'entity.other.attribute-name.class.css',
        'entity.other.attribute-name.id.css',
        'entity.other.attribute-name.pseudo-class.css',
        'entity.other.attribute-name.pseudo-element.css',
        'entity.other.attribute-name.parent-selector.css',
        'meta.selector.css punctuation.definition.entity.css', // the `.` and `:`
      ],
      settings: { foreground: type },
    },

    {
      scope: [
        'support.type.property-name', // CSS property, JSON key
        'meta.property-name', // a CSS property the grammar doesn't know
        'meta.object-literal.key',
        'variable.other.property', // the `b` in `a.b`
        'variable.other.object.property',
        'variable.object.property', // `#priv`
        'entity.other.attribute-name', // HTML and JSX attributes
        'entity.name.tag.yaml', // a YAML key, not a tag
        'punctuation.support.type.property-name', // the quotes on a JSON key
      ],
      settings: { foreground: property },
    },

    {
      scope: [
        'variable.css', // a custom property being declared
        'variable.argument.css', // and read, inside `var()`
        'variable.scss',
        'variable.other.normal.shell',
        'variable.other.assignment.shell',
        'variable.other.special.shell',
        'variable.other.positional.shell',
      ],
      settings: { foreground: variable },
    },

    {
      scope: [
        'punctuation',
        'keyword.operator', // =, =>, +, and CSS combinators
        'meta.brace',
        'punctuation.definition.tag', // < and > around an HTML tag
      ],
      settings: { foreground: punctuation },
    },

    /* Back to plain text. Each of these is more specific than the rule it
       overrides, so it wins wherever both match. */
    {
      scope: [
        'variable.parameter',
        /* `${…}` in a template literal is code, so it reads as code. The
           scopes inside it still win where they are more specific. */
        'meta.template.expression',
        /* The shell grammar scopes every bare argument as an unquoted
           string, which would turn most of a command line green. A word is
           not a string for having no quotes round it. */
        'string.unquoted',
        /* The MDX grammar scopes markdown's own delimiters as strings —
           backticks, `**`, link brackets, fence markers — which would make
           every run of syntax green. A link's destination is
           `string.other.link`, which none of these match, so it stays a
           string. */
        'string.other.begin',
        'string.other.end',
        'string.other.strong',
        'string.other.emphasis',
        'string.other.strikethrough',
        /* And it scopes a fence's language name as a function. */
        'entity.name.function.mdx',
      ],
      settings: { foreground: text },
    },

    /* Markdown, where bold and italic are the content rather than
       highlighting. */
    {
      scope: ['markup.heading', 'entity.name.section'],
      settings: { foreground: keyword, fontStyle: 'bold' },
    },
    { scope: 'markup.bold', settings: { fontStyle: 'bold' } },
    { scope: 'markup.italic', settings: { fontStyle: 'italic' } },
    {
      scope: ['markup.underline.link', 'string.other.link'],
      settings: { foreground: fn },
    },
    { scope: 'markup.inserted', settings: { foreground: string } },
    { scope: 'markup.deleted', settings: { foreground: deleted } },
    { scope: 'markup.changed', settings: { foreground: constant } },
  ],
} satisfies ThemeRegistrationRaw;
