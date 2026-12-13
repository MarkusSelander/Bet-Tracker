/* eslint-env jest */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { DisplayProvider } from '../contexts/DisplayContext';
import BetTicketDialog from './BetTicketDialog';

test('privacy mode keeps the existing stake private until requested and preserves its submitted value', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.setItem('bt.hideAmounts', 'true');
  const root = createRoot(document.createElement('div'));
  const bet = { bet_id: 'b1', game: 'Viking vs Brann', bet: 'Brann', odds: 2, stake: 412.25 };
  const submit = jest.fn();
  try {
    await act(async () => {
      root.render(
        <DisplayProvider>
          <BetTicketDialog open mode="edit" bet={bet} onSubmit={submit} />
        </DisplayProvider>
      );
    });
    const stake = () => document.querySelector('[data-testid="ticket-stake"]');
    expect(stake().textContent).toContain('Vis innsats');
    expect(document.querySelector('input[type=number][id=ticket-stake]')).toBeNull();
    await act(async () => document.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true })));
    expect(submit.mock.calls[0][0].stake).toBe('412.25');
    await act(async () => stake().click());
    expect(stake().type).toBe('number');
    expect(stake().required).toBe(true);
    expect(stake().value).toBe('412.25');
  } finally {
    act(() => root.unmount());
    localStorage.clear();
    document.documentElement.removeAttribute('data-hide-amounts');
  }
});
