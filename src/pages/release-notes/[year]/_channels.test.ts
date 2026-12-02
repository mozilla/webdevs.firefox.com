import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { channelsAt } from './_channels.ts';

const releases = new Map([
  ['160', Temporal.PlainDate.from('2026-11-10')],
  ['161', Temporal.PlainDate.from('2026-11-24')],
  ['162', Temporal.PlainDate.from('2026-12-08')],
  ['163', Temporal.PlainDate.from('2027-01-12')],
]);

describe('channelsAt', () => {
  it('labels the current version and the two after it', () => {
    const channels = channelsAt(
      releases,
      Temporal.PlainDate.from('2026-12-02'),
    );
    assert.deepEqual(
      [...channels],
      [
        ['161', 'Release'],
        ['162', 'Beta'],
        ['163', 'Nightly'],
      ],
    );
  });

  it('moves on as soon as the release date is reached', () => {
    const channels = channelsAt(
      releases,
      Temporal.PlainDate.from('2026-12-08'),
    );
    assert.equal(channels.get('162'), 'Release');
    assert.equal(channels.get('163'), 'Beta');
    assert.equal(channels.get('161'), undefined);
  });

  it('leaves a channel out when no version is on it yet', () => {
    const channels = channelsAt(
      releases,
      Temporal.PlainDate.from('2027-01-12'),
    );
    assert.deepEqual([...channels], [['163', 'Release']]);
  });

  it('orders by date, not by version string', () => {
    const channels = channelsAt(
      new Map([
        ['15', Temporal.PlainDate.from('2012-08-28')],
        ['1.5', Temporal.PlainDate.from('2005-11-29')],
        ['2', Temporal.PlainDate.from('2006-10-24')],
      ]),
      Temporal.PlainDate.from('2007-01-01'),
    );
    assert.equal(channels.get('2'), 'Release');
    assert.equal(channels.get('15'), 'Beta');
    assert.equal(channels.get('1.5'), undefined);
  });

  it('labels nothing before the first release', () => {
    assert.equal(
      channelsAt(releases, Temporal.PlainDate.from('2020-01-01')).size,
      0,
    );
  });
});
