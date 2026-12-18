import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { FEED_LENGTH, feedItems } from './_feed-items.ts';
import { stream, type StreamItem, type StreamRelease } from './_stream.ts';

const site = new URL('https://webdevs.firefox.com');

const post = (title: string, date: string): StreamItem => ({
  title,
  href: `/blog/${date.slice(0, 4)}/${title}/`,
  date: Temporal.PlainDate.from(date),
  summary: { text: `About ${title}`, html: `About ${title}` },
});

const release = (
  version: string,
  date: string,
  options: Partial<StreamRelease> = {},
): StreamRelease => ({
  title: `Firefox ${version} release notes for developers`,
  href: `/release-notes/${date.slice(0, 4)}/${version}/`,
  date: Temporal.PlainDate.from(date),
  hasShipped: true,
  subPage: undefined,
  ...options,
});

describe('stream', () => {
  it('merges posts and releases, newest first', () => {
    const items = stream(
      [post('a', '2026-06-01'), post('b', '2026-08-01')],
      [release('150', '2026-07-01')],
    );
    assert.deepEqual(
      items.map(({ title }) => title),
      ['b', 'Firefox 150 release notes for developers', 'a'],
    );
  });

  it('leaves out releases that have not shipped', () => {
    const items = stream(
      [],
      [
        release('150', '2026-07-01'),
        release('151', '2026-08-01', { hasShipped: false }),
      ],
    );
    assert.deepEqual(
      items.map(({ title }) => title),
      ['Firefox 150 release notes for developers'],
    );
  });

  it('leaves out release sub-pages', () => {
    const items = stream(
      [],
      [
        release('3', '2008-06-17'),
        release('3', '2008-06-17', {
          title: 'Updating extensions for Firefox 3',
          subPage: 'updating_extensions',
        }),
      ],
    );
    assert.equal(items.length, 1);
  });

  it('keeps nothing release-specific', () => {
    const [item] = stream([], [release('150', '2026-07-01')]);
    assert.ok(item);
    assert.equal('hasShipped' in item, false);
    assert.equal('subPage' in item, false);
  });
});

describe('feedItems', () => {
  it(`keeps only the newest ${FEED_LENGTH}`, () => {
    const posts = Array.from({ length: FEED_LENGTH + 5 }, (_, i) =>
      post(
        `p${i}`,
        Temporal.PlainDate.from('2026-01-01').add({ days: i }).toString(),
      ),
    );
    const items = feedItems(stream(posts, []), site);
    assert.equal(items.length, FEED_LENGTH);
    assert.equal(items[0]?.title, `p${FEED_LENGTH + 4}`);
  });

  it('dates items at midnight UTC, with absolute links', () => {
    const [item] = feedItems([post('a', '2026-06-01')], site);
    assert.ok(item);
    assert.equal(item.pubDate.toISOString(), '2026-06-01T00:00:00.000Z');
    assert.equal(item.link, 'https://webdevs.firefox.com/blog/2026/a/');
  });

  it('describes a post by its summary, and a release by its title', () => {
    const items = feedItems(
      stream([post('a', '2026-06-01')], [release('150', '2026-07-01')]),
      site,
    );
    assert.deepEqual(
      items.map(({ description }) => description),
      ['Firefox 150 release notes for developers', 'About a'],
    );
  });
});
