/* eslint-env jest */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { localDateKey, monthRange } from '../lib/calendar';
import { chartQuery, parseFilters, previousPeriodRange, toAnalyticsApiSearch, toBetsApiSearch } from '../lib/filters';
import { setMoneyRates } from '../lib/format';
import { dashboardSearch } from '../lib/queries';
import { queryKeys } from '../lib/queryClient';
import AnalyticsPage from './AnalyticsPage';
import BetsPage from './BetsPage';
import CalendarPage from './CalendarPage';
import Dashboard from './Dashboard';

const USER = { name: 'Test', email: 'test@example.com', currency: 'NOK' };
const today = localDateKey();

function daysAgo(n) {
  const date = new Date();
  date.setDate(date.getDate() - n);
  return localDateKey(date);
}

const BETS = [
  {
    bet_id: 'b1',
    date: today,
    time: '18:00:00',
    game: 'Brann vs Molde',
    bet: 'Brann',
    odds: 2.1,
    stake: 200,
    status: 'won',
    result: 220,
    sport: 'Fotball',
    bookie: 'Coolbet',
    legs: [],
  },
  {
    bet_id: 'b2',
    date: today,
    time: '20:00:00',
    game: 'Arsenal vs Chelsea (+1)',
    bet: 'Arsenal',
    odds: 3.4,
    stake: 100,
    status: 'pending',
    result: 0,
    sport: 'Fotball',
    bookie: 'Unibet',
    ticket_type: 'combo',
    total_matches: 2,
    legs: [
      { match: 'Arsenal vs Chelsea', market: '1X2', outcome: 'Arsenal', odds: 1.7, status: 'pending' },
      { match: 'Liverpool vs Spurs', market: '1X2', outcome: 'Liverpool', odds: 2.0, status: 'won' },
    ],
  },
  {
    bet_id: 'b3',
    date: daysAgo(3),
    time: '12:00:00',
    game: 'Sinner vs Alcaraz',
    bet: 'Sinner',
    odds: 1.9,
    stake: 300,
    status: 'lost',
    result: -300,
    sport: 'Tennis',
    bookie: 'Bet365',
    legs: [],
  },
];

const CHART = [
  { date: daysAgo(6), daily_pl: -150, cumulative_pl: -150, bets: 2, daily_stake: 300, cumulative_stake: 300 },
  { date: daysAgo(3), daily_pl: -300, cumulative_pl: -450, bets: 1, daily_stake: 300, cumulative_stake: 600 },
  { date: daysAgo(1), daily_pl: 900, cumulative_pl: 450, bets: 3, daily_stake: 500, cumulative_stake: 1100 },
  { date: today, daily_pl: 220, cumulative_pl: 670, bets: 2, daily_stake: 200, cumulative_stake: 1300 },
];

const STATS = {
  total_bets: 8,
  total_stake: 1300,
  total_profit_loss: 670,
  roi: 51.5,
  won_count: 4,
  lost_count: 2,
  push_count: 0,
  pending_count: 1,
  cashed_count: 1,
  win_rate: 66.7,
  current_streak: 2,
  current_streak_type: 'won',
  best_win_streak: 3,
  worst_loss_streak: 2,
};

const BREAKDOWN = [
  { name: 'Fotball', bets: 6, win_rate: 70, stake: 900, result: 800, roi: 88.9, profit_loss: 800, won: 4, lost: 1 },
  { name: 'Tennis', bets: 2, win_rate: 0, stake: 400, result: -130, roi: -32.5, profit_loss: -130, won: 0, lost: 2 },
];

const SUMMARY = {
  stats: STATS,
  chart: CHART,
  sports: BREAKDOWN,
  leagues: [],
  odds_range: BREAKDOWN,
  bookmakers: BREAKDOWN,
  tipsters: [],
  ticket_types: [],
  sport_options: ['Fotball', 'Tennis'],
  bookie_options: ['Coolbet'],
  tipster_options: [],
};

function seededClient() {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  for (const period of ['7', '30', '90']) {
    client.setQueryData(queryKeys.dashboard(dashboardSearch(new Date(), period)), {
      summary: SUMMARY,
      recent: BETS,
      pending: BETS.filter((bet) => bet.status === 'pending'),
    });
    const prev = previousPeriodRange(period);
    client.setQueryData(
      queryKeys.analyticsSummary(toAnalyticsApiSearch({ period: 'custom', from: prev.from, to: prev.to })),
      { ...SUMMARY, stats: { ...STATS, total_profit_loss: 200, roi: 10 } }
    );
  }
  client.setQueryData(queryKeys.analyticsSummary(chartQuery(parseFilters(''))), SUMMARY);
  client.setQueryData(queryKeys.bets(toBetsApiSearch(parseFilters(''))), BETS);
  const now = new Date();
  const { dateFrom, dateTo } = monthRange(now.getFullYear(), now.getMonth());
  client.setQueryData([...queryKeys.calendarBets(dateFrom, dateTo), 'legs'], BETS);
  return client;
}

async function renderAt(path, element, user = USER) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(
      <QueryClientProvider client={seededClient()}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<Outlet context={{ user }} />}>
              <Route path={path.split('?')[0]} element={element} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
  });
  return {
    text: container.textContent,
    container,
    cleanup: () => {
      act(() => root.unmount());
      container.remove();
    },
  };
}

let errors;

beforeAll(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
});

// CRA runs Jest with resetMocks, so mocks must be set up per test.
beforeEach(() => {
  errors = [];
  jest.spyOn(console, 'error').mockImplementation((...args) => errors.push(args.map(String).join(' ')));
  // Give ResponsiveContainer a real size so the charts draw instead of bailing out at 0×0.
  jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    width: 960,
    height: 320,
    top: 0,
    left: 0,
    right: 960,
    bottom: 320,
    x: 0,
    y: 0,
    toJSON() {},
  });
});

afterEach(() => {
  console.error.mockRestore();
  Element.prototype.getBoundingClientRect.mockRestore();
});

test('overview renders hero, metrics, exposure and recent bets', async () => {
  const view = await renderAt('/dashboard', <Dashboard />);
  expect(view.text).toContain('Oversikt');
  expect(view.text).toContain('Resultat · 30 dager');
  expect(view.text).toContain('Åpne spill');
  expect(view.text).toContain('Siste spill');
  expect(view.container.querySelector('[data-testid="heat-strip"]')).not.toBeNull();
  expect(view.container.querySelector('[data-testid="pending-bet-b2"]')).not.toBeNull();
  const chart = view.container.querySelector('[data-testid="dashboard-chart"]');
  expect(chart.querySelector('svg.recharts-surface')).not.toBeNull();
  expect(chart.querySelectorAll('linearGradient').length).toBeGreaterThanOrEqual(2);
  expect(chart.querySelector('pattern')).not.toBeNull();
  expect(chart.querySelector('.recharts-area-curve')).not.toBeNull();
  expect(chart.querySelector('.recharts-bar-rectangle')).toBeNull();
  expect(chart.textContent).toContain('+670');
  view.cleanup();
  expect(errors).toEqual([]);
});

test('bets ledger renders rows and expands combo legs', async () => {
  const view = await renderAt('/bets', <BetsPage />);
  expect(view.container.querySelector('[data-testid="bet-row-b1"]')).not.toBeNull();
  const toggle = view.container.querySelector('[aria-controls="legs-b2"]');
  expect(toggle).not.toBeNull();
  await act(async () => toggle.click());
  expect(view.container.textContent).toContain('Liverpool vs Spurs');
  view.cleanup();
  expect(errors).toEqual([]);
});

test('the new bet shortcut opens creation without discarding the current ledger search', async () => {
  const view = await renderAt('/bets?new=1&q=Brann', <BetsPage />);
  try {
    const dialog = document.querySelector('[data-testid="bet-details-dialog"]');
    expect(dialog.querySelector('[data-testid="ticket-game"]').value).toBe('');
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    expect(document.querySelector('[data-testid="bet-details-dialog"]')).toBeNull();
    expect(view.container.querySelectorAll('[data-testid^="bet-row-"]')).toHaveLength(1);
    expect(view.container.querySelector('[data-testid="bet-row-b1"]')).not.toBeNull();
  } finally {
    view.cleanup();
  }
  expect(errors).toEqual([]);
});

test('clearing a no-match search restores the ledger and grid with updated open bet totals', async () => {
  const view = await renderAt('/bets?q=unknown', <BetsPage />);
  try {
    expect(view.text).toContain('Ingen spill passer til søket');
    await act(async () => view.container.querySelector('[aria-label="Tøm søk"]').click());
    expect(view.container.querySelectorAll('[data-testid^="bet-row-"]')).toHaveLength(3);
    expect(view.container.querySelector('[data-testid="kpi-active-stake"]').textContent).toContain('100,00 kr');
    await act(async () => view.container.querySelector('[data-testid="view-grid"]').click());
    expect(view.container.querySelectorAll('[data-testid^="bet-card-"]')).toHaveLength(3);
  } finally {
    view.cleanup();
  }
  expect(errors).toEqual([]);
});

test('ledger distinguishes signed USD results from the possible payout of an open bet', async () => {
  setMoneyRates({ nokPerUsd: 10 });
  const view = await renderAt('/bets', <BetsPage />, { ...USER, currency: 'USD' });
  try {
    const row = (id) => view.container.querySelector(`[data-testid="bet-row-${id}"]`).textContent;
    expect(row('b1')).toContain('Vunnet');
    expect(row('b1')).toContain('+22,00$');
    expect(row('b3')).toContain('Tapt');
    expect(row('b3')).toContain('−30,00$');
    expect(row('b2')).toContain('Åpen');
    expect(row('b2')).toContain('til 34 $');
  } finally {
    view.cleanup();
    setMoneyRates({ nokPerUsd: null });
  }
});

test('calendar renders the heat grid and the selected day', async () => {
  const view = await renderAt('/calendar', <CalendarPage />);
  expect(view.container.querySelector('[data-testid="calendar-day-panel"]')).not.toBeNull();
  expect(view.text).toContain('Valgt dag');
  expect(view.text).toContain('Brann vs Molde');
  view.cleanup();
  expect(errors).toEqual([]);
});

test('analytics renders the workspace with breakdowns', async () => {
  const view = await renderAt('/analytics', <AnalyticsPage />);
  expect(view.text).toContain('Akkumulert resultat');
  expect(view.text).toContain('Hvor kommer resultatet fra?');
  expect(view.container.querySelector('[data-testid="insight-best-sport"]')).not.toBeNull();
  view.cleanup();
  expect(errors).toEqual([]);
});

test('selecting a dashboard period updates the heat strip and links while open bets stay all-time', async () => {
  const view = await renderAt('/dashboard', <Dashboard />);
  const days = () => view.container.querySelectorAll('[data-testid="heat-strip"] a');
  try {
    expect(days()).toHaveLength(30);
    for (const period of ['7', '90']) {
      await act(async () => view.container.querySelector(`[aria-label="Siste ${period} dager"]`).click());
      expect(days()).toHaveLength(Number(period));
      expect(days()[0].getAttribute('href')).toContain(daysAgo(Number(period) - 1));
      expect(view.container.querySelector('[data-testid="dashboard-chart-link"]').getAttribute('href')).toBe(
        `/analytics?period=${period}`
      );
      expect(view.container.querySelector('[data-testid="dashboard-pending-link"]').getAttribute('href')).toBe(
        '/bets?status=pending'
      );
      expect(
        view.container.querySelector('[data-testid="dashboard-outcomes"] a[href*="status=won"]').getAttribute('href')
      ).toBe(`/bets?period=${period}&status=won`);
    }
  } finally {
    view.cleanup();
  }
  expect(errors).toEqual([]);
});

test('a settled single ticket identifies the match and result, while an open ticket shows possible payout', async () => {
  const view = await renderAt('/dashboard', <Dashboard />);
  const dialog = () => document.querySelector('[data-testid="bet-details-dialog"]');
  try {
    await act(async () => view.container.querySelector('[data-testid="recent-bet-b1"]').click());
    expect(Array.from(dialog().querySelectorAll('h2'), (node) => node.textContent)).toContain('Brann vs Molde');
    expect(dialog().textContent).toContain('+220,00kr');
    expect(dialog().textContent).not.toContain('Mulig utbetaling');
    await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
    await act(async () => view.container.querySelector('[data-testid="pending-bet-b2"]').click());
    expect(dialog().textContent).toContain('Mulig utbetaling');
    expect(dialog().textContent).toContain('340,00kr');
    expect(dialog().textContent).toContain('Liverpool vs Spurs');
  } finally {
    view.cleanup();
  }
  expect(errors).toEqual([]);
});

test('stake input uses the stored kroner amount and previews the selected display unit', async () => {
  setMoneyRates({ nokPerUsd: 10 });
  const view = await renderAt('/bets', <BetsPage />, { ...USER, currency: 'USD' });
  try {
    await act(async () =>
      view.container.querySelector('[data-testid="bet-row-b1"] button[aria-label^="Vis detaljer"]').click()
    );
    await act(async () => document.querySelector('[data-testid="bet-details-edit"]').click());
    const input = document.querySelector('[data-testid="ticket-stake"]');
    expect(input.value).toBe('200');
    expect(input.parentElement.textContent).toContain('kr');
    expect(input.closest('form').textContent).toContain('20,00 $');
  } finally {
    view.cleanup();
    setMoneyRates({ nokPerUsd: null });
  }
  expect(errors).toEqual([]);
});

test('each outcome has a keyboard link to the right bets and previews the matching count', async () => {
  const view = await renderAt('/dashboard', <Dashboard />);
  try {
    const ring = view.container.querySelector('[data-testid="dashboard-outcomes"]');
    const links = ring.querySelectorAll('li a');
    const labels = { won: 'Vunnet', lost: 'Tapt', pending: 'Åpne', push: 'Push', cashed: 'Cashout' };
    expect(links).toHaveLength(5);
    for (const [status, label] of Object.entries(labels)) {
      const link = Array.from(links).find((node) => node.textContent.startsWith(label));
      expect(link.getAttribute('href')).toBe(`/bets?period=30&status=${status}`);
      await act(async () => link.focus());
      expect(ring.querySelector('span[aria-hidden="true"]').textContent).toBe(`${STATS[`${status}_count`]}${label}`);
    }
  } finally {
    view.cleanup();
  }
  expect(errors).toEqual([]);
});

test('focusing a daily result marks the curve and arrow keys keep calendar links in sync', async () => {
  const view = await renderAt('/dashboard', <Dashboard />);
  try {
    const days = view.container.querySelectorAll('[data-testid="heat-strip"] a');
    const point = () => view.container.querySelector('.recharts-reference-dot');
    const preview = () => view.container.querySelector('[data-testid="daily-preview"]');
    await act(async () => days[29].focus());
    expect(point()).not.toBeNull();
    expect(preview().textContent).toContain('+220,00 kr');
    await act(async () => days[29].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })));
    expect(document.activeElement).toBe(days[28]);
    expect(days[28].getAttribute('href')).toContain(daysAgo(1));
    expect(preview().textContent).toContain('+900,00 kr');
    await act(async () => days[0].focus());
    expect(point()).toBeNull();
    expect(preview().textContent).toContain('Ingen spill');
    await act(async () => days[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
    expect(preview()).toBeNull();
    expect(document.activeElement).toBe(days[0]);
  } finally {
    view.cleanup();
  }
  expect(errors).toEqual([]);
});

test('dashboard toggles the reference curve while keeping the current result and form links', async () => {
  const view = await renderAt('/dashboard', <Dashboard />);
  try {
    const chart = view.container.querySelector('[data-testid="dashboard-chart"]');
    const toggle = [...view.container.querySelectorAll('button')].find((button) =>
      button.textContent.includes('Sammenlign')
    );
    const count = () => chart.querySelectorAll('.recharts-line-curve').length;
    const original = count();
    await act(async () => toggle.click());
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(count()).toBe(original + 1);
    expect(chart.textContent).toContain('+670');
    const links = view.container.querySelectorAll('ol[aria-label="Siste oppgjorte spill"] a');
    expect(links.length).toBe(BETS.filter((row) => row.status !== 'pending').length);
    expect(links[0].getAttribute('href')).toContain('/calendar?');
    await act(async () => toggle.click());
    expect(count()).toBe(original);
  } finally {
    view.cleanup();
  }
  expect(errors).toEqual([]);
});
