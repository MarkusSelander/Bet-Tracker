import * as Dialog from '@radix-ui/react-dialog';
import { Eye, Pencil, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useDisplay } from '../contexts/DisplayContext';
import { formatBetDate, getMatchSummary } from '../lib/betsDisplay';
import {
  defaultCreateValues,
  dialogTitle,
  formatExpectedDate,
  missingComboLegs,
  potentialReturn,
  shouldShowDetailField,
  submitLabel,
  ticketViewLegs,
  valuesFromBet,
  visibleFooterActions,
} from '../lib/betTicket';
import { PRODUCT_LABELS, STATUS_LABELS, TICKET_TYPE_LABELS, formatCurrency } from '../lib/format';
import BetLegs, { BetProgress } from './BetLegs';
import BetMatchMark, { BetLeague } from './BetMatchMark';
import BookmakerLogo from './BookmakerLogo';
import Money from './ds/Money';
import StatusBadge from './ds/StatusBadge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';

const STATUS_ORDER = ['pending', 'won', 'lost', 'push', 'cashed'];

const TICKET_CHROME_KEYS = new Set(['ticket_type', 'total_matches', 'cashout_amount', 'display_id', 'result']);

function Field({ id, label, children }) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="text-xs text-text-secondary mb-1.5 block">
        {label}
      </Label>
      {children}
    </div>
  );
}

function displayValue(key, values, currency) {
  const value = values?.[key];
  if (key === 'ticket_type') return TICKET_TYPE_LABELS[value] || value;
  if (key === 'product') return PRODUCT_LABELS[value] || value;
  if (key === 'status') return STATUS_LABELS[value] || value;
  if (key === 'expected_result_date') return formatExpectedDate(value);
  if (key === 'cashout_amount') return formatCurrency(value, currency);
  if (key === 'result') {
    const amount = formatCurrency(value, currency);
    return value >= 0 ? `+${amount}` : amount;
  }
  return value;
}

function TicketView({ bet, currency }) {
  const match = getMatchSummary(bet);
  const legs = ticketViewLegs(bet);
  const pending = bet.status === 'pending';
  const type = match.prefix || TICKET_TYPE_LABELS[bet.ticket_type] || 'Enkelt';
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-sm">{type}</span>
        {bet.bookie && <BookmakerLogo name={bet.bookie} />}
        {bet.display_id != null && <span className="text-xs text-text-muted figure">#{bet.display_id}</span>}
        <StatusBadge status={bet.status} className="ml-auto" />
      </div>
      <div className="flex items-center gap-3">
        <BetMatchMark match={match.primary} data={legs[0] || bet} combo={match.isCombo} />
        <div className="min-w-0 flex-1 break-words">
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-text-muted">
            {bet.date && <span className="figure">{formatBetDate(bet.date, bet.time)}</span>}
            {!match.isCombo && <BetLeague name={bet.league || legs[0]?.league} data={legs[0] || bet} />}
          </div>
          <h2 className="mt-0.5 text-lg font-bold leading-snug">{bet.game || match.primary}</h2>
          {bet.bet && <p className="mt-1 text-sm text-text-secondary">{bet.bet}</p>}
        </div>
      </div>
      <dl className="space-y-2 border-y border-dashed border-border py-4 text-sm text-text-secondary">
        <div className="flex items-baseline justify-between gap-3">
          <dt>{match.isCombo ? 'Totalodds' : 'Odds'}</dt>
          <dd className="font-semibold text-text-primary figure">{bet.odds > 0 ? Number(bet.odds).toFixed(2) : '—'}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt>Innsats</dt>
          <dd>
            <Money value={bet.stake} currency={currency} />
          </dd>
        </div>
        {bet.cashout_amount != null && (
          <div className="flex items-baseline justify-between gap-3">
            <dt>Cashout</dt>
            <dd>
              <Money value={bet.cashout_amount} currency={currency} tone="text-warning" />
            </dd>
          </div>
        )}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-hairline pt-2">
          <dt>{pending ? 'Mulig utbetaling' : 'Resultat'}</dt>
          <dd>
            <Money
              value={pending ? potentialReturn(bet) : bet.result}
              currency={currency}
              signed={!pending}
              className="font-heading text-xl font-bold sm:text-2xl"
              fractionClassName="text-[0.75em]"
            />
          </dd>
        </div>
      </dl>
      {missingComboLegs(bet) && (
        <p className="text-[13px] text-text-secondary">Noen utvalg mangler. Synkroniser på nytt for å hente resten.</p>
      )}
      {legs.length > 0 && (
        <div data-testid="bet-details-legs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-2">
            <h3 className="text-sm font-semibold">Utvalg</h3>
            {match.isCombo && <BetProgress bet={bet} />}
          </div>
          <BetLegs bet={bet} />
        </div>
      )}
    </div>
  );
}

export default function BetTicketDialog({ open, mode = 'view', bet, onOpenChange, ...props }) {
  const active = Boolean(open && (mode === 'create' || bet));
  // Keep the current ticket visible while Radix runs its exit animation.
  const [last, setLast] = useState(null);
  if (active && (mode !== last?.mode || bet !== last?.bet)) setLast({ mode, bet });
  const ticket = active ? { mode, bet } : last;
  if (!ticket) return null;
  return (
    <Dialog.Root open={active} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/60 duration-200 data-[state=open]:animate-in data-[state=open]:fade-in data-[state=closed]:animate-out data-[state=closed]:fade-out" />
        <Dialog.Content
          data-testid="bet-details-dialog"
          className="fixed inset-x-0 bottom-0 z-[101] max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-2xl border border-border bg-surface text-text-primary shadow-popover data-[state=open]:duration-300 data-[state=closed]:duration-200 data-[state=open]:ease-out sm:inset-y-0 sm:left-auto sm:w-full sm:max-w-xl sm:max-h-none sm:rounded-none sm:border-y-0 sm:border-r-0 data-[state=open]:animate-in data-[state=closed]:animate-out max-sm:data-[state=open]:slide-in-from-bottom max-sm:data-[state=closed]:slide-out-to-bottom sm:data-[state=open]:slide-in-from-right sm:data-[state=closed]:slide-out-to-right"
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-hairline bg-surface px-4 py-3 sm:px-6">
            <Dialog.Title className="text-lg font-bold">{dialogTitle(ticket.mode)}</Dialog.Title>
            <Dialog.Description className="sr-only">
              {ticket.mode === 'view' ? ticket.bet?.game : 'Fyll inn kamp, utvalg, innsats og odds.'}
            </Dialog.Description>
            <Dialog.Close
              className="grid h-9 w-9 place-items-center rounded-lg text-text-secondary hover:bg-elevated"
              aria-label="Lukk"
            >
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>
          <TicketContent key={`${ticket.mode}-${ticket.bet?.bet_id}`} {...ticket} {...props} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function TicketContent({ mode = 'view', bet, currency = 'NOK', onRequestEdit, onDelete, onSubmit }) {
  const readOnly = mode === 'view';
  const actions = visibleFooterActions({ mode, onEdit: onRequestEdit, onDelete });
  const [values, setValues] = useState(() => (mode === 'create' ? defaultCreateValues() : valuesFromBet(bet)));
  const [detailsOpen, setDetailsOpen] = useState(false);
  const { hidden } = useDisplay();
  const [revealed, setRevealed] = useState(false);
  const stakeInput = useRef(null);
  const maskStake = hidden && mode === 'edit' && !revealed && bet?.stake != null;
  useEffect(() => {
    if (revealed) stakeInput.current?.focus();
  }, [revealed]);
  const detailValues = readOnly ? bet : values;

  const patch = (key, value) => setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (readOnly) return;
    onSubmit?.(values);
  };

  const extraDetailKeys = [
    ['sport', 'Sport'],
    ['tipster', 'Tipster'],
    ['league', 'Liga'],
    ['ticket_type', 'Type'],
    ['product', 'Produkt'],
    ['total_matches', 'Kamper'],
    ['result', 'Resultat'],
    ['expected_result_date', 'Forventet oppgjør'],
    ['cashout_amount', 'Cashout'],
    ['display_id', 'Kupong-ID'],
    ['source_id', 'Kilde-ID'],
  ].filter(([key]) => (readOnly ? !TICKET_CHROME_KEYS.has(key) : key !== 'sport' && key !== 'tipster'));

  const footer = (
    <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-hairline bg-surface py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {actions.includes('edit') ? (
        <Button type="button" variant="secondary" data-testid="bet-details-edit" onClick={() => onRequestEdit?.(bet)}>
          <Pencil className="w-4 h-4" />
          Rediger
        </Button>
      ) : null}
      {actions.includes('delete') ? (
        <Button
          type="button"
          variant="ghost"
          data-testid="bet-details-delete"
          onClick={() => onDelete?.(bet)}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="w-4 h-4" />
          Slett
        </Button>
      ) : null}
      {actions.includes('submit') ? <Button type="submit">{submitLabel(mode)}</Button> : null}
      {actions.includes('details') ? (
        <Button
          type="button"
          variant="secondary"
          className="order-first mr-auto max-sm:px-2"
          data-testid="bet-ticket-details-toggle"
          onClick={() => setDetailsOpen((openDetails) => !openDetails)}
          aria-expanded={detailsOpen}
        >
          {detailsOpen ? 'Skjul detaljer' : 'Detaljer'}
        </Button>
      ) : null}
    </div>
  );

  const detailsPanel = detailsOpen ? (
    <div className="space-y-3 pt-1" data-testid="bet-ticket-details-panel">
      {shouldShowDetailField('date', { mode, values: detailValues }) ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field id="ticket-date" label="Dato">
            <Input
              id="ticket-date"
              type="date"
              value={detailValues.date || ''}
              onChange={(e) => patch('date', e.target.value)}
              readOnly={readOnly}
              required={!readOnly}
            />
          </Field>
          {shouldShowDetailField('time', { mode, values: detailValues }) ? (
            <Field id="ticket-time" label="Tid">
              <Input
                id="ticket-time"
                type="time"
                step="1"
                value={detailValues.time || ''}
                onChange={(e) => patch('time', e.target.value)}
                readOnly={readOnly}
              />
            </Field>
          ) : null}
        </div>
      ) : null}

      {shouldShowDetailField('notes', { mode, values: detailValues }) ? (
        <Field id="ticket-notes" label="Notater">
          <Textarea
            id="ticket-notes"
            value={detailValues.notes || ''}
            onChange={(e) => patch('notes', e.target.value)}
            readOnly={readOnly}
            placeholder="Notater om spillet..."
            className="min-h-[80px]"
          />
        </Field>
      ) : null}

      <dl>
        {extraDetailKeys.map(([key, label]) =>
          shouldShowDetailField(key, { mode, values: detailValues }) ? (
            <div key={key} className="flex items-start justify-between gap-4 border-b border-hairline py-2">
              <dt className="text-xs text-text-secondary shrink-0 pt-0.5">{label}</dt>
              <dd
                data-money={key === 'result' || key === 'cashout_amount' || undefined}
                className={`text-sm text-right break-words min-w-0 ${
                  key === 'result'
                    ? detailValues.result >= 0
                      ? 'text-primary font-medium'
                      : 'text-destructive font-medium'
                    : ''
                }`}
              >
                {displayValue(key, detailValues, currency)}
              </dd>
            </div>
          ) : null
        )}
      </dl>

      {!readOnly && missingComboLegs(bet) ? (
        <p className="rounded-md border border-hairline bg-sunken px-3 py-2 text-xs text-text-muted">
          Kun første utvalg er lagret. Synk på nytt fra Coolbet for å hente øvrige bein.
        </p>
      ) : null}

      {!readOnly && shouldShowDetailField('legs', { mode, values: detailValues }) ? (
        <div className="space-y-2" data-testid="bet-details-legs">
          <p className="text-xs text-text-secondary">Utvalg</p>
          <BetLegs bet={detailValues} />
        </div>
      ) : null}
    </div>
  ) : null;

  return (
    <div className="px-4 pt-5 sm:px-6">
      {readOnly ? (
        <div className="space-y-3">
          <TicketView bet={detailValues} currency={currency} />
          {detailsPanel}
          {footer}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_180px] gap-3">
            <Field id="ticket-game" label="Kamp">
              <Input
                id="ticket-game"
                data-testid="ticket-game"
                value={values.game}
                onChange={(e) => patch('game', e.target.value)}
                required
                placeholder="f.eks. Manchester United vs Liverpool"
              />
            </Field>
            <Field id="ticket-status" label="Status">
              <Select value={values.status} onValueChange={(value) => patch('status', value)}>
                <SelectTrigger id="ticket-status" data-testid="ticket-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_ORDER.map((status) => (
                    <SelectItem key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3 max-sm:[&>div:first-child]:col-span-2 sm:grid-cols-[minmax(0,1fr)_140px_120px]">
            <Field id="ticket-bet" label="Utvalg">
              <Input
                id="ticket-bet"
                data-testid="ticket-bet"
                value={values.bet}
                onChange={(e) => patch('bet', e.target.value)}
                required
                placeholder="f.eks. Manchester United vinner"
              />
            </Field>
            <Field id="ticket-stake" label="Innsats">
              {maskStake ? (
                <Button
                  id="ticket-stake"
                  data-testid="ticket-stake"
                  type="button"
                  variant="secondary"
                  className="w-full gap-1.5 px-1"
                  onClick={() => setRevealed(true)}
                >
                  <Eye /> Vis innsats
                </Button>
              ) : (
                <>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-text-muted">
                      kr
                    </span>
                    <Input
                      ref={stakeInput}
                      id="ticket-stake"
                      data-testid="ticket-stake"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      value={values.stake}
                      onChange={(e) => patch('stake', e.target.value)}
                      required
                      placeholder="100"
                      className="pl-8"
                    />
                  </div>
                  {currency !== 'NOK' && values.stake && (
                    <p data-money className="mt-1 text-xs text-text-secondary">
                      {formatCurrency(values.stake, currency)}
                    </p>
                  )}
                </>
              )}
            </Field>
            <Field id="ticket-odds" label="Odds">
              <Input
                id="ticket-odds"
                data-testid="ticket-odds"
                type="number"
                inputMode="decimal"
                step="0.01"
                value={values.odds}
                onChange={(e) => patch('odds', e.target.value)}
                required
                placeholder="2.50"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:[&>div:last-child]:col-span-2">
            <Field id="ticket-sport" label="Sport">
              <Input
                id="ticket-sport"
                data-testid="ticket-sport"
                value={values.sport}
                onChange={(e) => patch('sport', e.target.value)}
                placeholder="Fotball"
              />
            </Field>
            <Field id="ticket-tipster" label="Tipster">
              <Input
                id="ticket-tipster"
                data-testid="ticket-tipster"
                value={values.tipster}
                onChange={(e) => patch('tipster', e.target.value)}
                placeholder="Valgfritt"
              />
            </Field>
            <Field id="ticket-bookie" label="Bookmaker">
              <div className="flex items-center gap-2">
                <Input
                  id="ticket-bookie"
                  data-testid="ticket-bookie"
                  value={values.bookie}
                  onChange={(e) => patch('bookie', e.target.value)}
                  placeholder="Bet365"
                />
                {values.bookie && <BookmakerLogo name={values.bookie} />}
              </div>
            </Field>
          </div>

          {detailsPanel}
          {footer}
        </form>
      )}
    </div>
  );
}
