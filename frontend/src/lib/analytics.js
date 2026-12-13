import { monthRange } from './calendar.js';
import { withDrawdown } from './tone.js';

export function settledBets(stats) {
  if (stats?.won_count != null) {
    return stats.won_count + (stats.lost_count || 0) + (stats.push_count || 0) + (stats.cashed_count || 0);
  }
  return Math.max(0, (stats?.total_bets || 0) - (stats?.pending_count || 0));
}

export function reportFilters(month, { sport, bookie, tipster }) {
  const [year, number] = month.split('-').map(Number);
  const { dateFrom, dateTo } = monthRange(year, number - 1);
  return { period: 'custom', from: dateFrom, to: dateTo, sport, bookie, tipster };
}

// The summary API sends one row per day with activity, oldest first.
export function resultCalendar(rows) {
  const months = new Map();
  for (const row of rows) {
    if (!/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(row?.date)) continue;
    const key = row.date.slice(0, 7);
    if (!months.has(key)) {
      months.set(key, { key, days: new Map(), result: 0, bets: 0 });
    }
    const month = months.get(key);
    month.days.set(row.date, row);
    month.result += row.daily_pl;
    month.bets += row.bets;
  }
  return months;
}

export function parseOpeningBalance(input) {
  const value = input.trim().replace(/\s/g, '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const amount = Number(value);
  return Number.isSafeInteger(Math.round(amount * 100)) ? amount : null;
}

export function balanceHistory(chart, opening) {
  return withDrawdown(chart).map((row) => ({
    ...row,
    balance: opening + row.cumulative_pl,
  }));
}
