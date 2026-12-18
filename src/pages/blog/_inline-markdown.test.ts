import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { inlineMarkdown } from './_inline-markdown.ts';

describe('inlineMarkdown', () => {
  it('renders code, emphasis and strong, as HTML and as text', () => {
    assert.deepEqual(inlineMarkdown('Use `<select>`, *really* **now**'), {
      text: 'Use <select>, really now',
      html: 'Use <code>&lt;select&gt;</code>, <em>really</em> <strong>now</strong>',
    });
  });

  it('escapes plain text', () => {
    assert.equal(inlineMarkdown('Tom & Jerry').html, 'Tom &amp; Jerry');
  });

  it('rejects links, raw HTML and block content', () => {
    assert.throws(() => inlineMarkdown('A [link](/x)'), /has a `link` node/);
    assert.throws(() => inlineMarkdown('A <select> here'), /has a `html` node/);
    assert.throws(() => inlineMarkdown('One\n\nTwo'), /single paragraph/);
    assert.throws(() => inlineMarkdown('- item'), /single paragraph/);
  });
});
