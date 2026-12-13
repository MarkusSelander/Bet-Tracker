const assert = require('node:assert/strict');
const { before, test } = require('node:test');

let ledger;
let presets;
let display;
before(async () => {
  ledger = await import('./betLedger.js');
  presets = await import('./betPresets.js');
  display = await import('./betsDisplay.js');
});

test('daily totals cover every page of a filtered day and exclude pending payouts', () => {
  const bets = Array.from({ length: 21 }, () => ({ date: '2026-12-12', status: 'won', result: 12, stake: 10 }));
  bets.push({ date: '2026-12-12', status: 'lost', result: -50, stake: 50 });
  bets.push({ date: '2026-12-12', status: 'pending', result: 1000, stake: 50, odds: 2 });
  bets.push({ date: '2026-12-11', status: 'cashed', result: -12, stake: 20 });
  const { days, stake, result, openStake, potential } = ledger.summarizeLedger(bets);
  assert.deepEqual(days.get('2026-12-12'), { count: 23, settled: 22, result: 202 });
  assert.deepEqual(days.get('2026-12-11'), { count: 1, settled: 1, result: -12 });
  assert.deepEqual({ stake, result, openStake, potential }, { stake: 330, result: 190, openStake: 50, potential: 50 });
  assert.equal(ledger.ledgerDayLabel('2025-12-31', new Date(2026, 0, 1)), 'I går');
});

test('sorting by result keeps open tickets last in either direction', () => {
  const bets = [{ status: 'pending' }, { result: 200 }, { result: -20 }];
  assert.deepEqual(display.betOrders(bets, 'result').desc, [bets[1], bets[2], bets[0]]);
  assert.deepEqual(display.betOrders(bets, 'result').asc, [bets[2], bets[1], bets[0]]);
});

test('ticket progress counts only settled selections and marks unreported legs as incomplete', () => {
  const legs = ['WON', 'lost', 'VOIDED', 'pending', 'unknown', null].map((status) => ({ status }));
  assert.deepEqual(ledger.ticketProgress({ legs, total_matches: 8 }), { settled: 3, count: 8, complete: false });
  assert.equal(ledger.legStatus('voided').label, 'Annullert');
  assert.equal(ledger.legStatus(null).tone, 'unknown');
  assert.equal(ledger.legStatus('constructor').tone, 'unknown');
});

test('match marks accept only trusted HTTPS providers and split explicit team separators', () => {
  assert.deepEqual(ledger.teamPair('Bodø/Glimt - Brann'), ['Bodø/Glimt', 'Brann']);
  assert.deepEqual(ledger.teamPair('Aston Villa vs. Man Utd'), ['Aston Villa', 'Man Utd']);
  assert.deepEqual(ledger.teamPair('One-off'), []);
  assert.equal(ledger.logoSource('https://images.fotmob.com/a.png'), 'https://images.fotmob.com/a.png');
  assert.equal(ledger.logoSource('https://images.fotmob.com.example.net/a.png'), null);
  assert.equal(ledger.logoSource('http://images.fotmob.com/a.png'), null);
});

test('filter presets are account-scoped and only restore filter parameters', () => {
  assert.notEqual(presets.presetKey({ user_id: 'a' }), presets.presetKey({ user_id: 'b' }));
  assert.equal(presets.presetKey({}), null);
  const filters = { q: 'all', period: '30', status: 'won', new: '1', month: '2026-12', date: '2026-12-12' };
  assert.equal(presets.presetQuery(filters), 'period=30&status=won&q=all');
});
