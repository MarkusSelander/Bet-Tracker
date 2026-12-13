import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  defaultCreateValues,
  dialogTitle,
  formatExpectedDate,
  formatLegKickoff,
  missingComboLegs,
  potentialReturn,
  shouldShowDetailField,
  submitLabel,
  ticketLegCount,
  ticketLegKey,
  ticketViewLegs,
  valuesFromBet,
  visibleFooterActions,
} from '../lib/betTicket';
import { PRODUCT_LABELS, STATUS_LABELS, TICKET_TYPE_LABELS, formatCurrency } from '../lib/format';
import BookmakerLogo from './BookmakerLogo';
import Money from './ds/Money';
import StatusBadge from './ds/StatusBadge';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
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

function formatOdds(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || value === '' || value == null) return null;
  return number.toFixed(2);
}

function ticketTypeLabel(type) {
  return String(TICKET_TYPE_LABELS[type] || type || 'Spill').toUpperCase();
}

function TicketLegRow({ leg, index }) {
  const meta = [formatLegKickoff(leg.start_time), leg.league, leg.sport].filter(Boolean).join(' · ');
  const odds = formatOdds(leg.odds);
  return (
    <div className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2 rounded-lg border border-hairline bg-sunken/60 px-3 py-3">
      <span className="pt-0.5 font-mono text-[10.5px] text-text-muted figure">
        {String(index + 1).padStart(2, '0')}
      </span>
      <div className="min-w-0">
        {meta ? <p className="text-[11px] text-text-muted">{meta}</p> : null}
        <p className="mt-0.5 text-sm font-semibold leading-snug">{leg.match || `Bein ${index + 1}`}</p>
        {leg.market ? <p className="mt-0.5 text-xs text-text-secondary">{leg.market}</p> : null}
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            {odds ? (
              <span className="shrink-0 rounded-md border border-border bg-elevated px-2 py-0.5 text-[13px] font-medium figure">
                {odds}
              </span>
            ) : null}
            {leg.outcome ? <span className="truncate text-[13px]">{leg.outcome}</span> : null}
          </div>
          {leg.status ? <StatusBadge status={leg.status} size="sm" /> : null}
        </div>
      </div>
    </div>
  );
}

function TicketView({ bet, currency }) {
  const type = bet.ticket_type;
  const count = ticketLegCount(bet);
  const odds = formatOdds(bet.odds);
  const pending = bet.status === 'pending';
  const legs = ticketViewLegs(bet);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 pr-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md border border-border bg-sunken px-2 py-0.5 font-mono text-[10.5px] font-medium tracking-[0.1em] text-text-secondary">
            {ticketTypeLabel(type)}
          </span>
          {count > 1 ? (
            <span className="rounded-md bg-elevated px-1.5 py-0.5 text-[11px] font-medium text-text-secondary figure">
              {count} bein
            </span>
          ) : null}
          {bet.bookie && <BookmakerLogo name={bet.bookie} />}
          {bet.display_id != null && bet.display_id !== '' ? (
            <span className="text-[11px] text-text-muted figure">#{bet.display_id}</span>
          ) : null}
        </div>
        <StatusBadge status={bet.status} />
      </div>

      <div className="break-words">
        <h2 className="text-lg font-bold">{bet.game}</h2>
        {bet.bet && <p className="mt-1 text-sm text-text-secondary">{bet.bet}</p>}
      </div>
      <dl className="grid gap-3 rounded-lg border border-hairline bg-sunken/50 p-4 sm:grid-cols-[1fr_1.3fr_1.4fr]">
        <div className="flex items-center justify-between sm:block">
          <dt className="text-[13px] text-text-secondary">Totalodds</dt>
          <dd className="font-heading text-lg font-bold figure sm:text-2xl">{odds || '—'}</dd>
        </div>
        <div className="flex items-center justify-between sm:block">
          <dt className="text-[13px] text-text-secondary">Innsats</dt>
          <dd>
            <Money
              value={bet.stake}
              currency={currency}
              className="font-heading text-lg font-bold sm:text-2xl"
              fractionClassName="text-[0.75em]"
            />
          </dd>
        </div>
        <div className="flex flex-wrap items-center justify-between sm:block sm:text-right">
          <dt className="text-[13px] text-text-secondary">{pending ? 'Mulig utbetaling' : 'Resultat'}</dt>
          <dd>
            <Money
              value={pending ? potentialReturn(bet) : bet.result}
              currency={currency}
              signed={!pending}
              className="font-heading text-lg font-bold sm:text-2xl"
              fractionClassName="text-[0.75em]"
            />
          </dd>
        </div>
      </dl>

      {bet.cashout_amount ? (
        <div className="flex items-center justify-between rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm font-semibold text-warning">
          <span>Cashout</span>
          <span className="figure">{formatCurrency(bet.cashout_amount, currency)}</span>
        </div>
      ) : null}

      {missingComboLegs(bet) ? (
        <p className="rounded-md border border-hairline bg-sunken px-3 py-2 text-xs text-text-muted">
          Kun første utvalg er lagret. Synk på nytt fra Coolbet for å hente øvrige bein.
        </p>
      ) : null}

      {legs.length > 0 ? (
        <div className="space-y-2" data-testid="bet-details-legs">
          {legs.map((leg, index) => (
            <TicketLegRow key={ticketLegKey(leg, index)} leg={leg} index={index} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function BetTicketDialog({ open, ...props }) {
  if (!open || (props.mode !== 'create' && !props.bet)) return null;
  return <TicketContent key={`${props.mode}-${props.bet?.bet_id}`} {...props} />;
}

function TicketContent({ mode = 'view', bet, currency = 'NOK', onOpenChange, onRequestEdit, onDelete, onSubmit }) {
  const readOnly = mode === 'view';
  const title = dialogTitle(mode);
  const actions = visibleFooterActions({ mode, onEdit: onRequestEdit, onDelete });
  const [values, setValues] = useState(() => (mode === 'create' ? defaultCreateValues() : valuesFromBet(bet)));
  const [detailsOpen, setDetailsOpen] = useState(false);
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
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-hairline pt-4">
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
          {detailValues.legs.map((leg, index) => (
            <TicketLegRow key={ticketLegKey(leg, index)} leg={leg} index={index} />
          ))}
        </div>
      ) : null}
    </div>
  ) : null;

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent
        data-testid="bet-details-dialog"
        className="max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-2xl grid-cols-[minmax(0,1fr)] overflow-y-auto p-4 sm:p-6"
      >
        <DialogHeader className={readOnly ? 'sr-only' : 'pr-8 text-left'}>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">
            {readOnly ? bet?.game : 'Fyll inn kamp, utvalg, innsats og odds.'}
          </DialogDescription>
        </DialogHeader>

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
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-text-muted">
                    kr
                  </span>
                  <Input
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
                  <p className="mt-1 text-xs text-text-secondary">{formatCurrency(values.stake, currency)}</p>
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
      </DialogContent>
    </Dialog>
  );
}
