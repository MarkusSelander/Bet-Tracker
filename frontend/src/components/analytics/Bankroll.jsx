import { useMemo, useState } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { useDisplay } from '../../contexts/DisplayContext';
import { balanceHistory, parseOpeningBalance } from '../../lib/analytics';
import { formatAxisAmount } from '../../lib/format';
import { AXIS_TICK, CHART } from '../../lib/theme';
import { ChartTooltipFrame, formatShortDate } from '../ds/ChartTooltip';
import Money from '../ds/Money';
import { EmptyState } from '../ds/Section';
import Segmented from '../ds/Segmented';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

const SERIES = [
  { value: 'balance', label: 'Saldo' },
  { value: 'drawdown', label: 'Drawdown' },
  { value: 'daily_stake', label: 'Innsats' },
];

function savedAmount(key) {
  try {
    return key ? (parseOpeningBalance(localStorage.getItem(key) || '') ?? 0) : 0;
  } catch {
    return 0;
  }
}

function OpeningBalance({ amount, onApply }) {
  const [input, setInput] = useState(() => String(amount).replace('.', ','));
  const value = parseOpeningBalance(input);
  return (
    <form
      className="flex max-w-full flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (value !== null) onApply(value);
      }}
    >
      <label className="text-xs text-text-secondary" htmlFor="bankroll-start">
        Startbeløp i kr
      </label>
      <Input
        id="bankroll-start"
        data-money=""
        className="w-32"
        inputMode="decimal"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        aria-invalid={value === null}
        aria-describedby={value === null ? 'bankroll-error' : undefined}
      />
      <Button variant="secondary" type="submit" disabled={value === null || value === amount}>
        Bruk
      </Button>
      {value === null && (
        <span id="bankroll-error" role="alert" className="basis-full text-xs text-destructive">
          Skriv inn null eller et positivt beløp med opptil to desimaler.
        </span>
      )}
    </form>
  );
}

function BalanceTooltip({ active, payload, currency }) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <ChartTooltipFrame
      title={
        row.date === 'Start'
          ? 'Ved periodestart'
          : new Date(`${row.date}T12:00:00`).toLocaleDateString('nb-NO', { dateStyle: 'long' })
      }
      rows={[
        { label: 'Beregnet saldo', value: <Money value={row.balance} currency={currency} /> },
        { label: 'Fra toppen', value: <Money value={row.drawdown} currency={currency} signed /> },
        row.date !== 'Start' && {
          label: 'Oppgjort innsats',
          value: <Money value={row.daily_stake} currency={currency} />,
        },
        row.date !== 'Start' && {
          label: 'Dagens resultat',
          value: <Money value={row.daily_pl} currency={currency} signed />,
        },
      ]}
    />
  );
}

function balanceDomain([min, max]) {
  const pad = (max - min) * 0.1 || 1;
  return [min - pad, max + pad];
}

export default function Bankroll({ data, currency, userId, onDateSelect }) {
  const { hidden } = useDisplay();
  const key = userId && `bt.bankroll.${userId}`;
  const [opening, setOpening] = useState(() => savedAmount(key));
  const [series, setSeries] = useState('balance');
  const rows = useMemo(() => balanceHistory(data, opening), [data, opening]);
  const history = useMemo(() => [{ date: 'Start', balance: opening, drawdown: 0 }, ...rows], [rows, opening]);
  const latest = history.at(-1);
  const trough = history.reduce((worst, row) => (row.drawdown < worst.drawdown ? row : worst));
  const stake = series === 'daily_stake';
  const color = series === 'drawdown' ? CHART.negative : CHART.positive;
  const baseline = series === 'balance' ? opening : 0;

  function apply(value) {
    setOpening(value);
    if (!key) return;
    try {
      localStorage.setItem(key, String(value));
      toast.success('Startbeløpet er lagret i denne nettleseren.');
    } catch {
      toast.info('Startbeløpet gjelder til du forlater visningen.');
    }
  }

  return (
    <section className="space-y-4 p-4 sm:p-5" aria-labelledby="bankroll-title" data-testid="analytics-bankroll">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="bankroll-title" className="eyebrow">
            Beregnet sluttsaldo
          </h2>
          <p className="mt-1 text-2xl font-semibold tracking-tight" aria-live="polite">
            <Money value={latest.balance} currency={currency} />
          </p>
        </div>
        {!hidden && <OpeningBalance amount={opening} onApply={apply} />}
      </div>
      <p className="text-xs leading-5 text-text-secondary">
        Saldoen er startbeløpet pluss resultatet i valgt periode, uten innskudd, uttak og åpne spill. Beregningen følger
        filtrene dine.
      </p>
      {!rows.length ? (
        <EmptyState title="Ingen spill i utvalget" />
      ) : (
        <>
          <dl className="flex flex-wrap gap-x-6 gap-y-3 border-y border-hairline py-3 text-xs text-text-secondary">
            <div>
              <dt>Startsaldo</dt>
              <dd className="mt-1 text-sm font-semibold">
                <Money value={opening} currency={currency} />
              </dd>
            </div>
            <div>
              <dt>Fra toppen nå</dt>
              <dd className="mt-1 text-sm font-semibold">
                <Money signed value={latest.drawdown} currency={currency} />
              </dd>
            </div>
            <div>
              <dt>Største fall {trough.drawdown < 0 && `· ${formatShortDate(trough.date)}`}</dt>
              <dd className="mt-1 text-sm font-semibold">
                <Money signed value={trough.drawdown} currency={currency} />
              </dd>
            </div>
          </dl>
          <Segmented label="Utvikling over tid" size="sm" options={SERIES} value={series} onChange={setSeries} />
          <div className="h-56" data-testid={`bankroll-chart-${series}`}>
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={stake ? rows : history}
                margin={{ left: 4, right: 4, top: 6 }}
                accessibilityLayer
                onClick={(state) => {
                  if (state?.activeLabel && state.activeLabel !== 'Start') onDateSelect(state.activeLabel);
                }}
                style={{ cursor: 'pointer' }}
              >
                <CartesianGrid vertical={false} stroke={CHART.grid} />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  minTickGap={30}
                  tick={AXIS_TICK}
                  tickFormatter={formatShortDate}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={AXIS_TICK}
                  orientation="right"
                  width={hidden ? 0 : 58}
                  domain={series === 'balance' ? balanceDomain : stake ? [0, 'auto'] : ['auto', 0]}
                  tickFormatter={(n) => (hidden ? '' : formatAxisAmount(n, currency))}
                />
                <Tooltip
                  cursor={{ stroke: CHART.axis, strokeDasharray: '3 3' }}
                  content={<BalanceTooltip currency={currency} />}
                  isAnimationActive={false}
                />
                <ReferenceLine y={baseline} stroke={CHART.axis} strokeDasharray="3 4" />
                {stake ? (
                  <Bar
                    dataKey="daily_stake"
                    fill={CHART.info}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={28}
                    isAnimationActive={false}
                  />
                ) : (
                  <Area
                    type="linear"
                    dataKey={series}
                    stroke={color}
                    strokeWidth={2.5}
                    fill={color}
                    fillOpacity={0.12}
                    baseValue={baseline}
                    dot={false}
                    isAnimationActive={false}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-text-muted">
            {stake
              ? 'Oppgjort innsats per dag med spill.'
              : series === 'drawdown'
                ? 'Fall fra høyeste beregnede saldo hittil, målt ved dagens slutt.'
                : 'Saldo etter hver dag med spill. Den stiplede linjen viser startbeløpet.'}
          </p>
        </>
      )}
    </section>
  );
}
