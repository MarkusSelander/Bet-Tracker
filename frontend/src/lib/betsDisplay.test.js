const assert = require('node:assert/strict');
const { before, test } = require('node:test');

let formatBetDate;
let getMatchSummary;
let getSelectionSummary;
let getBetSports;
let computeActiveKpis;
let sortBets;
let nextSortState;
let potentialProfit;

before(async () => {
  ({
    formatBetDate,
    getMatchSummary,
    getSelectionSummary,
    getBetSports,
    computeActiveKpis,
    sortBets,
    nextSortState,
    potentialProfit,
  } = await import('./betsDisplay.js'));
});

test('formatBetDate uses compact Norwegian date and time', () => {
  assert.equal(formatBetDate('2026-06-09', '19:35:00'), '9. jun 19:35');
  assert.equal(formatBetDate('2026-01-01'), '1. jan');
});

test('getMatchSummary prefixes combos and counts extra fixtures', () => {
  const summary = getMatchSummary({
    ticket_type: 'combo',
    total_matches: 2,
    game: 'Santos FC - Sport Victoria (+1)',
    legs: [{ match: 'Santos FC - Sport Victoria' }, { match: 'Brann - Viking' }],
  });
  assert.equal(summary.isCombo, true);
  assert.equal(summary.prefix, 'Kombi');
  assert.equal(summary.primary, 'Santos FC - Sport Victoria');
  assert.equal(summary.extraCount, 1);
});

test('getMatchSummary uses (+N) game extras when dashboard rows omit legs', () => {
  const summary = getMatchSummary({
    ticket_type: 'combo',
    game: 'David Martinez - Den lange (+3)',
    bet: 'Over 2.5',
  });
  assert.equal(summary.isCombo, true);
  assert.equal(summary.prefix, 'Kombi');
  assert.equal(summary.primary, 'David Martinez - Den lange');
  assert.equal(summary.extraCount, 3);
});

test('getSelectionSummary keeps first pick when extra fixtures are only in game', () => {
  const summary = getSelectionSummary({
    ticket_type: 'combo',
    game: 'David Martinez - Den lange (+3)',
    bet: 'Over 2.5',
    total_matches: 4,
  });
  assert.equal(summary.primary, 'Over 2.5');
  assert.equal(summary.extraCount, 3);
});

test('getSelectionSummary shows first outcome and remaining count', () => {
  const summary = getSelectionSummary({
    bet: 'Match Result · Santos',
    total_matches: 2,
    legs: [{ outcome: 'Santos eller uavgjort' }, { outcome: 'Brann' }],
  });
  assert.equal(summary.primary, 'Santos eller uavgjort');
  assert.equal(summary.extraCount, 1);
});

test('getBetSports collects unique sports for the +N pill', () => {
  const sports = getBetSports({
    sport: 'Football',
    legs: [{ sport: 'Football' }, { sport: 'Tennis' }],
  });
  assert.deepEqual(sports, ['Football', 'Tennis']);
});

test('computeActiveKpis sums pending stake and potential profit', () => {
  const kpis = computeActiveKpis([
    { status: 'pending', stake: 2, odds: 1.85 },
    { status: 'pending', stake: 10, odds: 2 },
    { status: 'won', stake: 50, odds: 2 },
  ]);
  assert.equal(kpis.count, 2);
  assert.equal(kpis.stake, 12);
  assert.equal(kpis.potential, 2 * 0.85 + 10);
});

test('potentialProfit never goes negative', () => {
  assert.equal(potentialProfit({ stake: 10, odds: 0.5 }), 0);
});

test('sortBets orders by date and toggles through nextSortState', () => {
  const rows = [
    { date: '2026-06-09', time: '19:35:00', game: 'B' },
    { date: '2026-06-10', time: '10:00:00', game: 'A' },
  ];
  const desc = sortBets(rows, 'date', 'desc');
  assert.equal(desc[0].date, '2026-06-10');
  assert.deepEqual(nextSortState('date', 'desc', 'match'), { key: 'match', dir: 'asc' });
  assert.deepEqual(nextSortState('match', 'asc', 'match'), { key: 'match', dir: 'desc' });
  assert.deepEqual(nextSortState('date', 'desc', 'date'), { key: 'date', dir: 'asc' });
  assert.deepEqual(nextSortState('match', 'desc', 'match'), { key: 'date', dir: 'desc' });
});

test('match sorting computes one label per row and preserves ties without changing the query cache', () => {
  let reads = 0;
  const source = ['Ås', 'Oslo', 'Bergen', 'Ørn', 'Oslo', 'Ås', 'Aalborg'];
  const bets = Object.freeze(
    source.map((match, id) => ({
      id,
      get game() {
        reads++;
        return match;
      },
    }))
  );
  const sorted = sortBets(bets, 'match', 'asc');
  const expected = [...bets].sort((a, b) => source[a.id].localeCompare(source[b.id], 'nb'));
  assert.deepEqual(
    sorted.map(({ id }) => id),
    expected.map(({ id }) => id)
  );
  assert.equal(reads, source.length);
  assert.equal(bets[0].id, 0);
});
