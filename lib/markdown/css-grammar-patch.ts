import type { LanguageRegistration } from 'shiki';

/**
 * Injection grammars that fill the gaps in Shiki's CSS grammar.
 *
 * The CSS grammar (the one VS Code ships) only recognizes functions,
 * keyword values and units from fixed allowlists, and they're older than
 * most of what this site writes about. Anything not on a list falls
 * through unscoped, and the fallthrough breaks the grammar as well as the
 * colors. In `scale: sibling-index();` the `)` ends the value, because the
 * grammar never saw the function open. Inside `calc(sibling-index() + 1px)`
 * everything after that `)` is misread, and `px` comes out as a property
 * name.
 *
 * The patterns here are **lowest priority** (the `R:` in each selector). The
 * grammar's own rules still win wherever they match, so `var(--x)`,
 * `calc()` and every known keyword keep their specific scopes. These rules
 * only ever see text the grammar would have left unscoped. That's why they
 * can afford to be general: "an identifier followed by `(`" is a function,
 * and "any other identifier in a value" is a keyword value.
 *
 * Each grammar is injected into both `source.css` and the HTML grammar,
 * because vscode-textmate looks up injections by the *root* grammar's scope
 * name. Without the HTML entry, a `<style>` block inside HTML would
 * still get the old behavior.
 */

const injectTo = ['source.css', 'text.html.basic'];

/** Unknown functions, keyword values and units inside a declaration's value. */
const values: LanguageRegistration = {
  name: 'css-patch-values',
  scopeName: 'source.css.patch.values',
  injectTo,
  repository: {},
  injectionSelector: 'R:source.css meta.property-value.css - comment - string',
  patterns: [
    {
      /* A begin/end pair rather than a match on the name, so the closing
         paren is consumed here and can't end the property value. */
      begin: String.raw`(?i)(?<![\w-])(-?[a-z][\w-]*)(\()`,
      beginCaptures: {
        1: { name: 'support.function.misc.css' },
        2: { name: 'punctuation.section.function.begin.bracket.round.css' },
      },
      end: String.raw`\)`,
      endCaptures: {
        0: { name: 'punctuation.section.function.end.bracket.round.css' },
      },
      name: 'meta.function.misc.css',
      patterns: [{ include: 'source.css#property-values' }],
    },
    {
      /* A unit the grammar doesn't know, like `lh`. The grammar has already
         taken the number, so this matches only the letters welded to it. */
      match: String.raw`(?i)(?<=\d)(?:[a-z]+|%)`,
      name: 'keyword.other.unit.css',
    },
    {
      match: String.raw`(?i)(?<![\w-])-?[a-z_][\w-]*(?![\w(-])`,
      name: 'support.constant.property-value.css',
    },
  ],
};

/** Pseudo-element and pseudo-class functions the grammar doesn't know, like `::picker()`. */
const selectors: LanguageRegistration = {
  name: 'css-patch-selectors',
  scopeName: 'source.css.patch.selectors',
  injectTo,
  repository: {},
  injectionSelector: 'R:source.css meta.selector.css - comment - string',
  patterns: [
    {
      begin: String.raw`(?i)(::?)([a-z][\w-]*)(\()`,
      beginCaptures: {
        0: { name: 'entity.other.attribute-name.pseudo-element.css' },
        1: { name: 'punctuation.definition.entity.css' },
        3: { name: 'punctuation.section.function.begin.bracket.round.css' },
      },
      end: String.raw`\)`,
      endCaptures: {
        0: { name: 'punctuation.section.function.end.bracket.round.css' },
      },
      patterns: [{ include: 'source.css#selector-innards' }],
    },
  ],
};

/**
 * The preludes of at-rules the grammar has no specific rule for —
 * `@container`, `@property`, `@scope`, `@starting-style`. It scopes the
 * keyword and leaves the rest of the line as one plain run.
 */
const atRules: LanguageRegistration = {
  name: 'css-patch-at-rules',
  scopeName: 'source.css.patch.at-rules',
  injectTo,
  repository: {},
  injectionSelector: 'R:source.css meta.at-rule.header.css - comment - string',
  patterns: [
    { match: String.raw`--[\w-]+`, name: 'variable.css' },
    /* The scoping roots in `@scope (.card) to (.content)`. */
    {
      match: String.raw`(\.)[\w-]+`,
      name: 'entity.other.attribute-name.class.css',
      captures: { 1: { name: 'punctuation.definition.entity.css' } },
    },
    {
      match: String.raw`(?i)(?<![\w-])(-?(?:\d*\.)?\d+)([a-z]+|%)?`,
      captures: {
        0: { name: 'constant.numeric.css' },
        2: { name: 'keyword.other.unit.css' },
      },
    },
    { match: '[<>]=?|=', name: 'keyword.operator.comparison.css' },
    {
      /* A feature name, as in `(width > 40ch)`. */
      match: String.raw`(?i)(?<![\w-])[a-z][\w-]*(?=\s*[:<>=])`,
      name: 'support.type.property-name.media.css',
    },
    {
      match: String.raw`(?i)\b(?:and|or|not|to|style)\b`,
      name: 'keyword.operator.logical.css',
    },
    {
      match: '[()]',
      name: 'punctuation.definition.parameters.bracket.round.css',
    },
  ],
};

export const cssGrammarPatch = [values, selectors, atRules];
