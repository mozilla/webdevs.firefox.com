import js from '@eslint/js';
import markdown from '@eslint/markdown';
import { defineConfig } from 'eslint/config';
import astro from 'eslint-plugin-astro';
import unicorn from 'eslint-plugin-unicorn';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const codeFiles = ['**/*.{js,mjs,cjs,ts,mts,cts,tsx,astro}'];

export default defineConfig([
  {
    // `CLAUDE.md` is a symlink to `AGENTS.md`; lint the file itself, once.
    // `.vrt/` holds the visual regression build and its screenshots — the
    // same generated output as `dist/`, plus Playwright's artifacts.
    // `.github/modernize/` is a local tool's runtime state, not project code.
    ignores: [
      'dist/',
      '.astro/',
      '.vrt/',
      'data/',
      '.github/modernize/',
      'CLAUDE.md',
    ],
  },

  {
    files: codeFiles,

    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      unicorn.configs.recommended,
      astro.configs.recommended,
    ],

    languageOptions: {
      parserOptions: {
        projectService: true,
        extraFileExtensions: ['.astro'],
      },
    },
    rules: {
      // Component files are PascalCase by Astro/Preact convention.
      'unicorn/filename-case': 'off',
      // Single-line JSDoc comments are idiomatic here.
      'unicorn/single-line-block-comment-style': 'off',
      'unicorn/no-asterisk-prefix-in-documentation-comments': 'off',
      'unicorn/name-replacements': 'off',
      // Numbers and booleans have one obvious string form, so `${year}` needs
      // no `String()`. The rest are spelled out because options replace the
      // strict preset's, and the rule's own defaults would allow them all.
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        {
          allowNumber: true,
          allowBoolean: true,
          allowAny: false,
          allowNullish: false,
          allowRegExp: false,
          allowNever: false,
          allowArray: false,
        },
      ],
    },
  },

  // `astro-eslint-parser` has no `projectService` support, so point it at the
  // tsconfig directly to keep type-aware rules working in `.astro` files.
  {
    files: ['**/*.astro'],
    languageOptions: {
      parserOptions: {
        projectService: false,
        project: './tsconfig.json',
      },
    },
  },

  // The `astro/client-side-ts` processor lints `<script>` blocks as virtual
  // `*.astro/*.ts` files, which the block above doesn't match. They aren't in
  // any tsconfig, so `projectService: true` leaks down from the base config as
  // a provided `programs` and the VS Code ESLint extension reports it as a
  // parsing error. Lint them without type information.
  {
    files: ['**/*.astro/*.ts', '**/*.astro/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: false,
      },
    },
  },

  // Config files run in Node, not the browser.
  {
    files: ['*.config.{js,ts,mjs}'],
    languageOptions: {
      globals: globals.nodeBuiltin,
    },
  },

  // Type-aware linting can't parse these; lint them syntactically.
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // `node:test`'s `describe` and `it` return promises that the runner awaits
  // itself, so every call in a test file would otherwise read as floating.
  {
    files: ['**/*.test.ts'],
    rules: {
      '@typescript-eslint/no-floating-promises': 'off',
    },
  },

  {
    files: ['**/*.md'],
    plugins: {
      markdown,
    },
    extends: ['markdown/recommended'],
  },
]);
