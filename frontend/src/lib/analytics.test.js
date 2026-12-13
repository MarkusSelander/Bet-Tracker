const assert = require('node:assert/strict');
const { test } = require('node:test');

test('monthly reports use a full local month and keep only supported analysis filters', async () => {
  const { reportFilters } = await import('./analytics.js');
  const { chartQuery } = await import('./filters.js');
  const selection = reportFilters('2024-02', {
    period: '7',
    from: '2024-02-02',
    sport: 'Tennis',
    bookie: 'A B',
    status: 'pending',
    tipster: 'Bo',
  });
  assert.equal(chartQuery(selection), 'date_from=2024-02-01&date_to=2024-02-29&sport=Tennis&bookie=A+B&tipster=Bo');
  assert.equal(reportFilters('2025-02', {}).to, '2025-02-28');
  assert.equal(reportFilters('2025-12', {}).to, '2025-12-31');
});

test('opening amounts accept Norwegian decimals and reject invalid or negative input', async () => {
  const { parseOpeningBalance } = await import('./analytics.js');
  assert.equal(parseOpeningBalance('0'), 0);
  assert.equal(parseOpeningBalance('1 234,56'), 1234.56);
  assert.equal(parseOpeningBalance('150.25'), 150.25);
  for (const input of ['', '-25', '0.001', '1e8', 'abc', '999999999999999999']) {
    assert.equal(parseOpeningBalance(input), null);
  }
});

test('day and month maps use daily profit, while balance follows cumulative results and includes the initial peak', async () => {
  const { balanceHistory, resultCalendar } = await import('./analytics.js');
  const rows = [
    { date: '2025-12-31', daily_pl: -100, cumulative_pl: -100, daily_stake: 100, bets: 1 },
    { date: '2026-01-02', daily_pl: 150, cumulative_pl: 50, daily_stake: 200, bets: 2 },
    { date: '2026-01-06', daily_pl: -80, cumulative_pl: -30, daily_stake: 90, bets: 1 },
  ];
  const months = resultCalendar(rows);
  assert.equal(months.get('2026-01').result, 70);
  assert.equal(months.get('2026-01').bets, 3);
  assert.equal(months.get('2025-12').days.get('2025-12-31'), rows[0]);
  const history = balanceHistory(rows, 500);
  assert.deepEqual(
    history.map((point) => point.balance),
    [400, 550, 470]
  );
  assert.deepEqual(
    history.map((point) => point.drawdown),
    [-100, 0, -80]
  );
});
