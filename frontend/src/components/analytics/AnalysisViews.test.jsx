/* eslint-env jest */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { DisplayProvider } from '../../contexts/DisplayContext';
import { useAnalyticsSummary } from '../../lib/queries';
import AnalysisReports from './AnalysisReports';
import Bankroll from './Bankroll';
import ResultMap from './ResultMap';

jest.mock('../../lib/queries', () => ({ useAnalyticsSummary: jest.fn() }));
const data = [
  { date: '2024-01-03', bets: 1, daily_pl: 180, cumulative_pl: 180, daily_stake: 100 },
  { date: '2024-02-29', bets: 2, daily_pl: -100, cumulative_pl: 80, daily_stake: 100 },
];
const filters = { sport: 'Tennis', period: '7' };
let root;
let container;

function click(label) {
  return act(async () =>
    Array.from(document.querySelectorAll('button'))
      .find((button) => button.textContent.startsWith(label))
      .click()
  );
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 600, height: 250 });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
  jest.restoreAllMocks();
});

test('a month opens a day map with dates and selected filters on its ledger links', async () => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <ResultMap data={data} filters={filters} currency="NOK" />
      </MemoryRouter>
    )
  );
  await click('Februar');
  expect(container.querySelector('a').getAttribute('href')).toBe(
    '/bets?period=custom&from=2024-02-29&to=2024-02-29&sport=Tennis'
  );
  expect(container.textContent).toContain('−100,00');
  await act(async () => container.querySelector('[aria-label="Forrige måned med spill"]').click());
  expect(container.querySelector('a').getAttribute('href')).toContain('from=2024-01-03');
});

test('bankroll adds the submitted starting amount, switches charts and stores it per account', async () => {
  await act(async () => root.render(<Bankroll data={data} userId="test" currency="NOK" />));
  const input = container.querySelector('input');
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, '250,25');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await click('Bruk');
  expect(localStorage.getItem('bt.bankroll.test')).toBe('250.25');
  expect(container.textContent).toContain('330,25');
  await click('Drawdown');
  expect(container.querySelector('[data-testid="bankroll-chart-drawdown"] .recharts-area-curve')).not.toBeNull();
  await click('Innsats');
  expect(container.querySelectorAll('.recharts-bar-rectangle')).toHaveLength(2);
  localStorage.setItem('bt.hideAmounts', 'true');
  await act(async () =>
    root.render(
      <DisplayProvider>
        <Bankroll data={data} userId="test" currency="NOK" />
      </DisplayProvider>
    )
  );
  expect(container.querySelector('input')).toBeNull();
  expect(container.textContent).not.toContain('330,25');
});

test('monthly data loads only when the report opens and old data cannot be exported under a new month', async () => {
  const summary = { chart: data, stats: { total_bets: 3, total_stake: 200, total_profit_loss: 80, pending_count: 1 } };
  useAnalyticsSummary.mockReturnValue({ data: summary });
  const render = () =>
    act(async () =>
      root.render(
        <MemoryRouter>
          <AnalysisReports filters={filters} summary={summary} currency="NOK" />
        </MemoryRouter>
      )
    );
  await render();
  expect(useAnalyticsSummary).not.toHaveBeenCalled();
  await click('Månedsrapport');
  expect(useAnalyticsSummary).toHaveBeenCalledWith('date_from=2024-02-01&date_to=2024-02-29&sport=Tennis');
  expect(document.querySelector('[role="dialog"]').textContent).toContain('2 av 3');
  expect(document.querySelector('[data-testid="download-monthly-report"]')).not.toBeNull();
  useAnalyticsSummary.mockReturnValue({ data: summary, isPlaceholderData: true });
  await act(async () => document.querySelector('[aria-label="Forrige rapportmåned"]').click());
  expect(useAnalyticsSummary).toHaveBeenCalledWith('date_from=2024-01-01&date_to=2024-01-31&sport=Tennis');
  expect(document.querySelector('[data-testid="download-monthly-report"]')).toBeNull();
});
