/* eslint-env jest */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { DisplayProvider } from '../contexts/DisplayContext';
import CalendarPage from '../pages/CalendarPage';
import Layout from './Layout';

jest.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ user: { name: 'Test' } }) }));
jest.mock('../lib/pageLoaders', () => ({ preloadPage() {} }));
jest.mock('../lib/queries', () => ({
  prefetchDashboard() {},
  useUsdRate: () => ({}),
  useBet: () => ({}),
  useCalendarBets: () => ({
    data: [{ bet_id: 'test', date: '2026-12-11', game: 'Brann', status: 'won', result: 72, stake: 50 }],
  }),
}));

function CurrentPage() {
  const { pathname, search } = useLocation();
  return <output>{pathname + search}</output>;
}

const find = (selector) => document.querySelector(selector);
const click = (selector) => act(async () => find(selector).click());
const key = (name, modifiers) =>
  act(async () => {
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, ...modifiers }));
  });

let root;
let container;
const { matchMedia } = window;

async function render(path, desktop = true) {
  window.matchMedia = (query) => ({
    matches: desktop && query.includes('min-width'),
    addEventListener() {},
    removeEventListener() {},
  });
  await act(async () => {
    root.render(
      <MemoryRouter key={path} initialEntries={[path]}>
        <DisplayProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="*" element={<CurrentPage />} />
            </Route>
          </Routes>
        </DisplayProvider>
      </MemoryRouter>
    );
  });
}

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  window.matchMedia = matchMedia;
  window.scrollTo.mockRestore();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  document.documentElement.removeAttribute('data-hide-amounts');
});

test('collapsed sidebar persists across reloads and keeps all destinations accessible', async () => {
  await render('/dashboard');
  await click('[aria-label="Skjul sidemeny"]');
  await render('/analytics');
  expect(find('[aria-label="Vis sidemeny"]').getAttribute('aria-expanded')).toBe('false');
  expect(find('[data-testid="nav-analytics"]').getAttribute('aria-current')).toBe('page');
  await click('[data-testid="nav-favorites"]');
  expect(find('output').textContent).toBe('/favorites');
});

test('mobile tabs open creation in the current ledger and expose account pages', async () => {
  await render('/bets?q=Brann', false);
  expect(find('nav[aria-label="Sider"]').querySelectorAll('a')).toHaveLength(5);
  await click('[data-testid="nav-new-bet"]');
  expect(find('output').textContent).toBe('/bets?q=Brann&new=1');
  await click('[aria-label="Åpne meny"]');
  expect(find('[role="dialog"] [data-testid="logout-btn"]')).not.toBeNull();
  expect(find('[data-testid="nav-favorites"]')).not.toBeNull();
  await click('[data-testid="nav-settings"]');
  expect(find('output').textContent).toBe('/settings');
  expect(find('[role="dialog"]')).toBeNull();
});

test('Cmd+K and Ctrl+K support keyboard navigation, dismissal and a literal ledger search', async () => {
  await render('/dashboard');
  await key('k', { metaKey: true });
  expect(document.activeElement).toBe(find('[role="combobox"]'));
  await key('ArrowUp');
  await key('Enter');
  expect(find('output').textContent).toBe('/bets?new=1');
  await key('k', { ctrlKey: true });
  await key('Escape');
  expect(find('[role="dialog"]')).toBeNull();
  await key('k', { ctrlKey: true });
  const input = find('[role="combobox"]');
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Brann & Molde');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await key('Enter');
  expect(find('output').textContent).toBe('/bets?q=Brann+%26+Molde');
});

async function swipe(dx, dy) {
  const grid = find('.calendar-grid');
  const origin = { clientX: 150, clientY: 130 };
  const target = { clientX: 150 + dx, clientY: 130 + dy };
  function dispatch(type, touches) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    grid.dispatchEvent(Object.assign(event, { touches, changedTouches: [target] }));
    return event.defaultPrevented;
  }
  let prevented;
  await act(async () => {
    dispatch('touchstart', [origin]);
    dispatch('touchmove', [target]);
    prevented = dispatch('touchend', []);
  });
  return prevented;
}

test('calendar swipes cross year boundaries while short or vertical touches keep the same month', async () => {
  await render('/calendar?month=2026-12&date=2026-12-11', false);
  const title = () => find('#calendar-month-title').textContent;
  expect(await swipe(-60, 100)).toBe(false);
  await swipe(-17, 0);
  expect(title()).toBe('desember 2026');
  expect(await swipe(-85, 8)).toBe(true);
  expect(title()).toBe('januar 2027');
  await swipe(90, 0);
  expect(title()).toBe('desember 2026');
  await click('[aria-label="Skjul beløp"]');
  expect(find('[data-testid="calendar-day-11"]').getAttribute('aria-label')).not.toContain('72');
});
