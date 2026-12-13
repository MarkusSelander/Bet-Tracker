const assert = require('node:assert/strict');
const { before, test } = require('node:test');

let comparePeriods;
let readLayout;
let DEFAULT_LAYOUT;
before(async () => {
  ({ comparePeriods, readLayout, DEFAULT_LAYOUT } = await import('./dashboard.js'));
});

test('comparison carries both curves across inactive days and leap day without inventing bets', () => {
  const current = [{ date: '2024-02-29', cumulative_pl: 49, bets: 2 }];
  const prior = [
    { date: '2024-02-20', cumulative_pl: -75 },
    { date: '2024-02-24', cumulative_pl: 120 },
  ];
  const result = comparePeriods(current, prior, '7', new Date(2024, 2, 3));
  assert.deepEqual(
    result.map((row) => row.previous_pl),
    [0, -75, -75, -75, -75, 120, 120]
  );
  assert.deepEqual(
    result.map((row) => row.cumulative_pl),
    [0, 0, 0, 49, 49, 49, 49]
  );
  assert.equal(result[3].previous_date, '2024-02-22');
  assert.equal(result[3].bets, 2);
  assert.equal(result[4].bets, 0);
  assert.equal(result[4].daily_pl, 0);
  assert.equal(current.length, 1);
  assert.equal(current[0].previous_pl, undefined);
});

test('dashboard accepts valid preferences and recovers from invalid or blocked storage', () => {
  const key = 'test';
  const valid = { order: ['metrics', 'summary', 'tickets'], metrics: ['average', 'count'] };
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    let value;
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => value } });
    value = JSON.stringify(valid);
    assert.deepEqual(readLayout(key), valid);
    for (const invalid of [
      { ...valid, metrics: [] },
      { ...valid, metrics: ['toString'] },
      { ...valid, metrics: ['count', 'count'] },
      { ...valid, order: ['metrics'] },
    ]) {
      value = JSON.stringify(invalid);
      assert.deepEqual(readLayout(key), DEFAULT_LAYOUT);
    }
    value = '{';
    assert.deepEqual(readLayout(key), DEFAULT_LAYOUT);
    Object.defineProperty(globalThis, 'localStorage', {
      get() {
        throw new Error('blocked');
      },
    });
    assert.deepEqual(readLayout(key), DEFAULT_LAYOUT);
  } finally {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage);
    else delete globalThis.localStorage;
  }
});
