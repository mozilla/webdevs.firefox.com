import assert from 'node:assert/strict';
import { test } from 'node:test';

import { expandExamples } from './specimen-examples.ts';

test('an example renders, then shows its source', () => {
  assert.equal(
    expandExamples('Before\n\n```mdx example\n> Quote\n```\n\nAfter'),
    'Before\n\n> Quote\n\n```mdx no-format\n> Quote\n```\n\nAfter',
  );
});

test('a longer fence can contain a shorter one', () => {
  const source = '````mdx example\n```js\nlet a;\n```\n````';
  assert.equal(
    expandExamples(source),
    '```js\nlet a;\n```\n\n````mdx no-format\n```js\nlet a;\n```\n````',
  );
});

test('tildes close only on tildes', () => {
  assert.equal(
    expandExamples('~~~mdx example\n```\n~~~'),
    '```\n\n~~~mdx no-format\n```\n~~~',
  );
});

test('other fences are left alone', () => {
  for (const source of [
    '```mdx\n> Quote\n```',
    '```mdx example-ish\n> Quote\n```',
    '  ```mdx example\n  > Quote\n  ```',
  ]) {
    assert.equal(expandExamples(source), source);
  }
});

test('an unclosed example is an error, not a swallowed page', () => {
  assert.throws(() => expandExamples('```mdx example\n> Quote'), /line 1/);
});
