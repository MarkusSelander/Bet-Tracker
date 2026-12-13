import { TICKET_TYPE_LABELS } from './format.js';

const MONTHS_SHORT = ['jan', 'feb', 'mar', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'des'];

const SORT_GETTERS = {
  date: (bet) => `${bet.date || ''}T${bet.time || '00:00:00'}`,
  sport: (bet) => (getBetSports(bet)[0] || '').toLowerCase(),
  match: (bet) => (getMatchSummary(bet).primary || '').toLowerCase(),
  selection: (bet) => (getSelectionSummary(bet).primary || '').toLowerCase(),
  bookie: (bet) => (bet.bookie || '').toLowerCase(),
  stake: (bet) => Number(bet.stake) || 0,
  odds: (bet) => Number(bet.odds) || 0,
  result: (bet) => (bet.status === 'pending' ? null : Number(bet.result) || 0),
  status: (bet) => bet.status || '',
};

export function parseGameExtras(game) {
  const raw = String(game || '').trim();
  const match = raw.match(/^(.*?)\s*\(\+(\d+)\)\s*$/);
  if (!match) return { name: raw, extra: 0 };
  return { name: match[1].trim(), extra: Number(match[2]) };
}

export function formatBetDate(date, time) {
  if (!date) return '—';
  const parts = String(date).split('-').map(Number);
  const monthIndex = (parts[1] || 0) - 1;
  const day = parts[2];
  if (!day || monthIndex < 0 || monthIndex > 11) return String(date);
  const month = MONTHS_SHORT[monthIndex];
  const clock = time ? String(time).slice(0, 5) : '';
  return clock ? `${day}. ${month} ${clock}` : `${day}. ${month}`;
}

function isComboBet(bet, extra) {
  const total = Number(bet?.total_matches) || 0;
  const legs = Array.isArray(bet?.legs) ? bet.legs.length : 0;
  return total > 1 || legs > 1 || extra > 0 || ['combo', 'system', 'betbuilder'].includes(bet?.ticket_type);
}

export function getBetSports(bet) {
  const seen = new Set();
  const sports = [];
  const add = (sport) => {
    const value = String(sport || '').trim();
    if (!value) return;
    const key = value.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    sports.push(value);
  };
  add(bet?.sport);
  for (const leg of bet?.legs || []) add(leg?.sport);
  return sports;
}

export function getMatchSummary(bet) {
  const parsed = parseGameExtras(bet?.game);
  const legs = Array.isArray(bet?.legs) ? bet.legs.filter((leg) => leg?.match) : [];
  const totalMatches = Math.max(Number(bet?.total_matches) || 0, legs.length, parsed.extra + (parsed.name ? 1 : 0));
  const combo = isComboBet(bet, parsed.extra);
  const primary = (legs[0]?.match || parsed.name || bet?.game || '').trim();
  const extraCount = Math.max(0, totalMatches - 1, parsed.extra, Math.max(0, legs.length - 1));
  return {
    isCombo: combo,
    prefix: combo ? (bet?.ticket_type !== 'single' && TICKET_TYPE_LABELS[bet?.ticket_type]) || 'Kombi' : null,
    primary,
    extraCount,
  };
}

export function getSelectionSummary(bet) {
  const legs = Array.isArray(bet?.legs) ? bet.legs : [];
  const labels = legs.map((leg) => leg?.outcome || leg?.market || '').filter(Boolean);
  const primary = labels[0] || bet?.bet || '';
  const knownCount = labels.length || (primary ? 1 : 0);
  const total = Math.max(knownCount, Number(bet?.total_matches) || 0);
  return {
    primary,
    extraCount: Math.max(0, total - 1, labels.length - 1),
  };
}

export function potentialProfit(bet) {
  const stake = Number(bet?.stake) || 0;
  const odds = Number(bet?.odds) || 0;
  return Math.max(0, stake * (odds - 1));
}

export function computeActiveKpis(bets) {
  const pending = (bets || []).filter((bet) => bet.status === 'pending');
  return {
    count: pending.length,
    stake: pending.reduce((sum, bet) => sum + (Number(bet.stake) || 0), 0),
    potential: pending.reduce((sum, bet) => sum + potentialProfit(bet), 0),
  };
}

const byName = new Intl.Collator('nb');

// One sort per field. Preserve the import order within ties and leave open results last.
export function betOrders(bets, key) {
  const field = SORT_GETTERS[key];
  const groups = new Map();
  const missing = [];
  for (const bet of bets) {
    const value = field(bet);
    if (value == null) {
      missing.push(bet);
      continue;
    }
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(bet);
  }
  const keys = [...groups.keys()];
  if (typeof keys[0] === 'number') keys.sort((a, b) => a - b);
  else if (key === 'date') keys.sort();
  else keys.sort(byName.compare);
  const asc = [];
  const desc = [];
  for (let i = 0; i < keys.length; i++) {
    asc.push(...groups.get(keys[i]));
    desc.push(...groups.get(keys[keys.length - 1 - i]));
  }
  return { asc: asc.concat(missing), desc: desc.concat(missing) };
}

export function statusDotClass(status) {
  if (status === 'won') return 'bg-primary';
  if (status === 'lost') return 'bg-destructive';
  if (status === 'cashed') return 'bg-warning';
  if (status === 'push') return 'bg-text-muted';
  return 'bg-accent';
}
