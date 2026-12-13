import { eachDay } from './calendar.js';
import { periodToRange, previousPeriodRange } from './filters.js';

export const SECTIONS = { summary: 'Resultat og utfall', metrics: 'Nøkkeltall', tickets: 'Siste og åpne spill' };
export const METRICS = {
  roi: 'ROI',
  wins: 'Treffprosent',
  stake: 'Omsatt',
  streak: 'På rad',
  average: 'Snittinnsats',
  count: 'Oppgjorte spill',
  best: 'Beste seiersrekke',
};
export const DEFAULT_LAYOUT = { order: Object.keys(SECTIONS), metrics: Object.keys(METRICS).slice(0, 4) };

export function readLayout(key) {
  try {
    const { order, metrics } = JSON.parse(localStorage.getItem(key));
    const valid = (list, choices) =>
      Array.isArray(list) && new Set(list).size === list.length && list.every((id) => Object.hasOwn(choices, id));
    if (
      valid(order, SECTIONS) &&
      order.length === DEFAULT_LAYOUT.order.length &&
      valid(metrics, METRICS) &&
      metrics.length >= 1 &&
      metrics.length <= 4
    )
      return { order, metrics };
  } catch {
    // Missing or blocked browser storage.
  }
  return DEFAULT_LAYOUT;
}

// Compare day 1 with day 1, including days without a settlement in either series.
function dailyCurve(rows, { from, to }) {
  const byDay = new Map(rows.map((row) => [row.date, row]));
  let cumulative = 0;
  return eachDay(from, to).map((date) => {
    const row = byDay.get(date);
    if (row) cumulative = row.cumulative_pl;
    return row || { date, cumulative_pl: cumulative, daily_pl: 0, daily_stake: 0, bets: 0 };
  });
}

export function comparePeriods(current, previous, period, now = new Date()) {
  const prior = dailyCurve(previous, previousPeriodRange(period, now));
  return dailyCurve(current, periodToRange(period, now)).map((row, index) => ({
    ...row,
    previous_date: prior[index].date,
    previous_pl: prior[index].cumulative_pl,
  }));
}
