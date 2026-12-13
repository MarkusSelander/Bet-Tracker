import { potentialProfit } from './betsDisplay.js';
import { ticketLegCount, ticketViewLegs } from './betTicket.js';
import { localDateKey } from './calendar.js';

// Calculate before paging. A day split across two pages must show the same total on both.
export function summarizeLedger(bets) {
  const days = new Map();
  const totals = { stake: 0, result: 0, open: 0, openStake: 0, potential: 0, days };
  for (const bet of bets) {
    let day = days.get(bet.date);
    if (!day) {
      day = { count: 0, settled: 0, result: 0 };
      days.set(bet.date, day);
    }
    day.count += 1;
    const stake = Number(bet.stake) || 0;
    totals.stake += stake;
    if (bet.status === 'pending') {
      totals.open += 1;
      totals.openStake += stake;
      totals.potential += potentialProfit(bet);
    } else {
      const result = Number(bet.result) || 0;
      day.result += result;
      day.settled += 1;
      totals.result += result;
    }
  }
  return totals;
}

const dayFormat = new Intl.DateTimeFormat('nb-NO', { day: 'numeric', month: 'long', year: 'numeric' });

export function ledgerDayLabel(date, now = new Date()) {
  if (!date) return 'Uten dato';
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  if (date === localDateKey(now)) return 'I dag';
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date === localDateKey(yesterday)) return 'I går';
  return dayFormat.format(parsed);
}

const LEG_STATUS = {
  won: { label: 'Vunnet', tone: 'won' },
  lost: { label: 'Tapt', tone: 'lost' },
  partially_won: { label: 'Delvis vunnet', tone: 'won' },
  partially_lost: { label: 'Delvis tapt', tone: 'lost' },
  push: { label: 'Push', tone: 'push' },
  void: { label: 'Annullert', tone: 'push' },
  cashed: { label: 'Cashout', tone: 'cashed' },
  pending: { label: 'Åpen', tone: 'pending' },
};
const ALIASES = {
  open: 'pending',
  pushed: 'push',
  cancelled: 'void',
  voided: 'void',
  win: 'won',
  loss: 'lost',
};
const UNKNOWN = { label: 'Ukjent', tone: 'unknown' };

export function legStatus(status) {
  const key = String(status || '')
    .trim()
    .toLowerCase();
  const canonical = Object.hasOwn(ALIASES, key) ? ALIASES[key] : key;
  return Object.hasOwn(LEG_STATUS, canonical) ? LEG_STATUS[canonical] : UNKNOWN;
}

export function ticketProgress(bet) {
  const legs = ticketViewLegs(bet);
  const known = ticketLegCount(bet);
  const settled = legs.filter((leg) => {
    const { tone } = legStatus(leg.status);
    return tone !== 'pending' && tone !== 'unknown';
  }).length;
  // Some imports only have the first selection, without a count.
  const complete = known > 1 && known === legs.length;
  return { settled, count: known, complete };
}

export function teamPair(match) {
  const sides = String(match || '')
    .trim()
    .split(/\s+(?:vs?\.?|mot|[-–—])\s+/i);
  return sides.length === 2 && sides.every(Boolean) ? sides : [];
}

// Only use provider-supplied image URLs. Never infer a club ID or contact a host named in imported text.
const LOGO_HOSTS = new Set(['api.sofascore.com', 'img.sofascore.com', 'www.sofascore.com', 'images.fotmob.com']);

export function logoSource(value) {
  if (!value || typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && LOGO_HOSTS.has(url.hostname) && !url.username && !url.password && !url.port
      ? url.href
      : null;
  } catch {
    return null;
  }
}
