import {
  Activity,
  ListChecks,
  Trophy,
  Coins,
  FileDown,
  Hourglass,
  Inbox,
  Percent,
  Plus,
  Target,
  Wallet,
} from 'lucide-react';
import { Fragment, useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import BetSummary from '../components/BetSummary';
import BetTicketDialog from '../components/BetTicketDialog';
import { ChartPreview } from '../components/ChartPreview';
import DashboardEditor from '../components/DashboardEditor';
import Delta from '../components/ds/Delta';
import HeatStrip from '../components/ds/HeatStrip';
import { Metric, MetricRail } from '../components/ds/Metric';
import Money from '../components/ds/Money';
import OutcomeBar, { outcomeItems } from '../components/ds/OutcomeBar';
import { EmptyState, LoadError, Panel, SectionHeader, TextLink } from '../components/ds/Section';
import Segmented from '../components/ds/Segmented';
import StatusBadge from '../components/ds/StatusBadge';
import PageHeader from '../components/PageHeader';
import PerformanceChart, { PerformanceLegend } from '../components/PerformanceChart';
import { Button } from '../components/ui/button';
import { useDisplay } from '../contexts/DisplayContext';
import { computeActiveKpis, formatBetDate, getMatchSummary } from '../lib/betsDisplay';
import { missingComboLegs } from '../lib/betTicket';
import { localDateKey, SETTLED } from '../lib/calendar';
import { comparePeriods, METRICS, readLayout } from '../lib/dashboard';
import {
  analyticsPath,
  betsPath,
  calendarPath,
  DASHBOARD_PERIODS,
  dashboardPeriod,
  periodToRange,
} from '../lib/filters';
import { formatCurrency, formatPercent, STATUS_LABELS, statusClass } from '../lib/format';
import { useBet, useDashboard, usePreviousDashboardSummary } from '../lib/queries';
import { curveSummary, delta, toneTextClass } from '../lib/tone';

const PENDING_PREVIEW = 6;
const PERIODS = DASHBOARD_PERIODS.map((value) => ({ value, label: `${value} d`, ariaLabel: `Siste ${value} dager` }));

function formatPoints(value) {
  return `${value.toLocaleString('nb-NO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} pp`;
}

function ExposurePanel({ bets, currency, onOpen }) {
  const kpis = computeActiveKpis(bets);
  const payout = kpis.stake + kpis.potential;
  const ordered = useMemo(() => [...bets].sort((a, b) => (Number(b.stake) || 0) - (Number(a.stake) || 0)), [bets]);
  const largest = ordered[0];
  const largestShare = kpis.stake > 0 && largest ? ((Number(largest.stake) || 0) / kpis.stake) * 100 : 0;

  return (
    <Panel aria-labelledby="exposure-title" className="min-w-0 overflow-hidden">
      <div className="p-5">
        <SectionHeader
          id="exposure-title"
          title="Åpne spill"
          action={
            <TextLink to={betsPath({ status: 'pending' })} data-testid="dashboard-pending-link">
              {kpis.count} åpne
            </TextLink>
          }
        />
      </div>

      {bets.length === 0 ? (
        <EmptyState
          icon={Hourglass}
          title="Ingen åpne spill"
          description="Når du har spill som venter på oppgjør, ser du innsats og mulig utbetaling her."
          className="py-10"
        />
      ) : (
        <>
          <dl
            className="flex flex-wrap justify-between border-y border-hairline text-center [&>div]:flex-1"
            aria-label="Mulig utbetaling og gevinst"
          >
            <div className="px-3 py-3">
              <dt className="eyebrow">I spill</dt>
              <dd className="mt-1.5 text-[15px] font-semibold font-heading">
                <Money value={kpis.stake} currency={currency} digits={0} />
              </dd>
            </div>
            <div className="border-l border-hairline px-3 py-3">
              <dt className="eyebrow">Utbetaling</dt>
              <dd className="mt-1.5 text-[15px] font-semibold font-heading">
                <Money value={payout} currency={currency} digits={0} />
              </dd>
            </div>
            <div className="border-l border-hairline px-3 py-3">
              <dt className="eyebrow">Gevinst</dt>
              <dd className="mt-1.5 text-[15px] font-semibold font-heading">
                <Money value={kpis.potential} currency={currency} digits={0} signed />
              </dd>
            </div>
          </dl>

          <div className="px-5 pt-4">
            <div className="flex items-baseline justify-between gap-3">
              <span className="eyebrow">Fordeling av innsats</span>
              {ordered.length > 1 ? (
                <span className="text-[11px] text-text-muted figure">
                  Største spill {largestShare.toLocaleString('nb-NO', { maximumFractionDigits: 0 })} %
                </span>
              ) : null}
            </div>
            <div
              className="mt-2 flex h-1.5 gap-[2px] overflow-hidden rounded-full"
              role="img"
              aria-label={`Innsatsen er fordelt på ${ordered.length} åpne spill`}
            >
              {ordered.map((bet, index) => (
                <span
                  key={bet.bet_id}
                  className="h-full bg-accent first:rounded-l-full last:rounded-r-full"
                  style={{
                    flexGrow: Number(bet.stake) || 0,
                    flexBasis: 0,
                    opacity: Math.max(0.28, 1 - index * 0.12),
                  }}
                />
              ))}
            </div>
          </div>

          <ul className="mt-3 flex-1 divide-y divide-hairline">
            {ordered.slice(0, PENDING_PREVIEW).map((bet) => (
              <li key={bet.bet_id}>
                <button
                  type="button"
                  data-testid={`pending-bet-${bet.bet_id}`}
                  aria-label={`Vis detaljer for ${getMatchSummary(bet).primary || bet.game}`}
                  onClick={() => onOpen(bet)}
                  className="interactive-row grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-3 text-left"
                >
                  <BetSummary bet={bet} />
                  <div className="text-right">
                    <p className="text-[13px] font-medium figure">
                      <Money value={bet.stake} currency={currency} digits={0} />
                      <span className="mx-1.5 text-text-muted">@</span>
                      <span className="text-text-secondary">{Number(bet.odds || 0).toFixed(2)}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-text-muted figure">
                      til <Money value={Number(bet.stake) * Number(bet.odds)} digits={0} currency={currency} />
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
          {ordered.length > PENDING_PREVIEW ? (
            <div className="border-t border-hairline px-5 py-3">
              <TextLink to={betsPath({ status: 'pending' })}>
                {ordered.length - PENDING_PREVIEW} flere åpne spill
              </TextLink>
            </div>
          ) : null}
        </>
      )}
    </Panel>
  );
}

function RecentBets({ bets, currency, onOpen }) {
  return (
    <Panel aria-labelledby="recent-title" className="min-w-0 overflow-hidden">
      <SectionHeader
        id="recent-title"
        title="Siste spill"
        action={<TextLink to={betsPath()}>Se alle</TextLink>}
        className="p-5"
      />
      <ul className="divide-y divide-hairline border-t border-hairline">
        {bets.map((bet) => (
          <li key={bet.bet_id}>
            <button
              type="button"
              data-testid={`recent-bet-${bet.bet_id}`}
              onClick={() => onOpen(bet)}
              className="interactive-row grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-6 sm:px-5"
            >
              <div className="min-w-0">
                <BetSummary bet={bet} showSelection={false} />
                <p className="mt-1 text-xs text-text-muted figure">
                  {formatBetDate(bet.date, bet.time)}
                  <span className="sm:hidden">
                    {' '}
                    · <Money value={bet.stake} currency={currency} digits={0} /> @ {Number(bet.odds).toFixed(2)}
                  </span>
                </p>
              </div>
              <div className="hidden text-right text-[13px] sm:block">
                <Money value={bet.stake} currency={currency} />
                <p className="mt-0.5 text-xs text-text-muted figure">Odds {Number(bet.odds).toFixed(2)}</p>
              </div>
              <div className="flex min-w-20 flex-col items-end gap-1 text-[13px] font-medium">
                {bet.status !== 'pending' && <Money value={bet.result} currency={currency} signed />}
                <StatusBadge status={bet.status} size="sm" />
              </div>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function DashboardMetrics({ stats, previous, period, currency, metrics }) {
  const {
    roi = 0,
    won_count: won = 0,
    lost_count: lost = 0,
    total_stake: stake = 0,
    current_streak_type: streak,
  } = stats;
  const settled = won + lost + (stats.push_count || 0) + (stats.cashed_count || 0);
  const analysis = analyticsPath({ period });
  const options = {
    roi: {
      icon: Percent,
      testId: 'roi-card',
      value: <span className={toneTextClass(roi)}>{formatPercent(roi, 1, { signed: true })}</span>,
      hint: previous && <Delta value={delta(roi, previous.roi || 0)} format={formatPoints} context="mot forrige" />,
    },
    wins: {
      icon: Target,
      testId: 'win-rate-card',
      value: formatPercent(stats.win_rate || 0),
      hint: `${won} vunnet · ${lost} tapt`,
    },
    stake: {
      icon: Wallet,
      to: betsPath({ period }),
      value: <Money value={stake} currency={currency} digits={0} />,
      hint: settled ? (
        <span>
          Snitt <Money value={stake / settled} currency={currency} digits={0} /> per spill
        </span>
      ) : (
        'Ingen oppgjorte spill'
      ),
    },
    streak: {
      icon: Activity,
      testId: 'streak-card',
      value: (
        <span className={streak === 'won' ? 'text-primary' : streak === 'lost' ? 'text-destructive' : ''}>
          {stats.current_streak || 0}
          <span className="ml-1.5 text-sm font-medium">
            {streak === 'won' ? 'vunnet' : streak === 'lost' ? 'tapt' : ''}
          </span>
        </span>
      ),
      hint: `Beste ${stats.best_win_streak || 0} V · verste ${stats.worst_loss_streak || 0} T`,
    },
    average: {
      icon: Coins,
      value: <Money value={settled ? stake / settled : null} currency={currency} />,
      hint: 'Per oppgjort spill',
    },
    count: { icon: ListChecks, value: settled, hint: `Av ${stats.total_bets || 0} spill`, to: betsPath({ period }) },
    best: { icon: Trophy, value: stats.best_win_streak || 0, hint: 'Vunnet på rad' },
  };
  const columns = ['', 'md:grid-cols-1', 'md:grid-cols-2', 'md:grid-cols-3', 'md:grid-cols-4'];
  return (
    <MetricRail columns={columns[metrics.length]} wideFrom="md" className="score-line rounded-none border-x-0">
      {metrics.map((id) => (
        <Metric key={id} valueKey={period} label={METRICS[id]} to={analysis} {...options[id]} />
      ))}
    </MetricRail>
  );
}

function FormGuide({ form, recent, period }) {
  const { from, to } = periodToRange(period);
  const results =
    form?.filter((row) => row.date && SETTLED.has(row.status)) ??
    recent
      .filter((bet) => SETTLED.has(bet.status) && bet.date >= from && bet.date <= to)
      .slice(0, 10)
      .reverse();
  if (!results.length) return null;
  return (
    <div className="mt-4 border-t border-hairline pt-4">
      <div className="mb-2.5 flex justify-between text-xs text-text-muted">
        <span>Siste oppgjør</span>
        <span>Nyeste →</span>
      </div>
      <ol className="grid grid-cols-10 gap-1" aria-label="Siste oppgjorte spill">
        {results.map(({ status, date, game, bet_id }) => {
          const label = `${game} · ${STATUS_LABELS[status]} · ${formatBetDate(date)}`;
          return (
            <li key={bet_id || label}>
              <Link
                to={calendarPath({ date, month: date.slice(0, 7) })}
                title={label}
                aria-label={label}
                className={`flex h-8 items-center justify-center rounded border font-heading text-xs font-bold transition-transform hover:-translate-y-0.5 ${statusClass(status)}`}
              >
                {STATUS_LABELS[status]?.[0]}
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Results({ stats, previous, period, currency, chartData, previousChart, compare, onCompare }) {
  const { hidden } = useDisplay();
  const available = Boolean(previousChart?.length && chartData.length);
  const series = useMemo(
    () => (compare && available ? comparePeriods(chartData, previousChart, period) : chartData),
    [compare, available, chartData, previousChart, period]
  );
  const navigate = useNavigate();
  const goToDate = useCallback((date) => navigate(calendarPath({ date, month: String(date).slice(0, 7) })), [navigate]);
  const pl = stats.total_profit_loss || 0;
  const curve = curveSummary(chartData);
  const range = periodToRange(period);
  const analysis = analyticsPath({ period });
  return (
    <Panel aria-labelledby="hero-title" className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-1 pt-5 sm:px-6">
        <div>
          <h2 id="hero-title" className="eyebrow">
            Resultat · {period} dager
          </h2>
          <Link to={analysis} data-testid="profit-loss-card" className="result-total mt-2 inline-block rounded-md">
            <Money
              key={pl}
              value={pl}
              currency={currency}
              signed
              className="font-heading text-[clamp(1.75rem,9vw,2.85rem)] font-semibold leading-none tracking-[-0.045em]"
              unitClassName="ml-2 text-[0.45em] tracking-normal"
              fractionClassName="text-[0.6em] tracking-normal opacity-80"
            />
          </Link>
          <div className="mt-2 min-h-5">
            {previous && !hidden && (
              <Delta
                value={delta(pl, previous.total_profit_loss || 0)}
                format={(value) => formatCurrency(value, currency, 0)}
                context={`mot forrige ${period} dager`}
              />
            )}
          </div>
        </div>
        {chartData.length > 0 && (
          <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs sm:gap-x-6">
            {[
              ['Topp', curve.peak],
              ['Bunn', curve.trough],
              ['Fra toppen', curve.drawdown],
            ].map(([label, amount]) => (
              <div key={label} className="flex items-baseline gap-1.5 sm:block">
                <dt className="text-text-muted">{label}</dt>
                <dd className="font-medium sm:mt-1 sm:text-sm">
                  <Money value={amount} currency={currency} digits={0} signed />
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div className="px-2 sm:px-3">
        <PerformanceChart
          data={series}
          currency={currency}
          height={270}
          testId="dashboard-chart"
          onDateSelect={goToDate}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-4 pt-2 max-sm:[&>ul]:w-full sm:px-6">
        <PerformanceLegend showDrawdown={curve.maxDrawdown < 0} />
        {available && (
          <button
            type="button"
            onClick={onCompare}
            aria-pressed={compare}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-hairline px-2 text-xs text-text-secondary transition-colors hover:bg-elevated aria-pressed:border-accent/40 aria-pressed:bg-accent/10 aria-pressed:text-accent"
          >
            <svg aria-hidden="true" width="22" height="14" viewBox="0 0 22 14" fill="none" strokeWidth="1.7">
              <path d="M1 12 8 6 13 8 21 1" stroke="currentColor" />
              <path d="M1 4 8 9 13 5 21 11" stroke="rgb(var(--accent))" strokeDasharray="3 2" />
            </svg>
            {compare ? 'Forrige periode' : 'Sammenlign'}
          </button>
        )}
        <TextLink to={analysis} data-testid="dashboard-chart-link">
          Se analyse
        </TextLink>
      </div>
      <div className="border-t border-hairline bg-sunken/30 px-4 py-3.5 sm:px-6">
        <HeatStrip from={range.from} to={range.to} rows={chartData} currency={currency} todayKey={localDateKey()} />
      </div>
    </Panel>
  );
}

export default function Dashboard() {
  const { user } = useOutletContext();
  const { hidden } = useDisplay();
  const layoutKey = `bt.dashboard.v1.${user?.user_id || 'local'}`;
  const [layout, setLayout] = useState(() => readLayout(layoutKey));
  const [compare, setCompare] = useState(false);
  function saveLayout(next) {
    setLayout(next);
    try {
      localStorage.setItem(layoutKey, JSON.stringify(next));
      toast.success('Oppsett lagret');
    } catch {
      toast.error('Oppsettet kan ikke lagres i denne nettleseren');
    }
  }
  const [search, setSearch] = useSearchParams();
  const period = dashboardPeriod(search);
  const [detailBet, setDetailBet] = useState(null);
  const currency = user?.currency || 'NOK';
  const { data: dashboard, isPending, isPlaceholderData, refetch } = useDashboard(period);
  const { data: previous } = usePreviousDashboardSummary(period);
  const summary = dashboard?.summary;
  const recentBets = dashboard?.recent ?? [];
  const pendingBets = dashboard?.pending ?? [];
  const { data: fullDetailBet } = useBet(detailBet?.bet_id, { enabled: missingComboLegs(detailBet) });
  const stats = summary?.stats;
  const chartData = Array.isArray(summary?.chart) ? summary.chart : [];
  const summaryProps = {
    stats,
    currency,
    period: dashboard?.period || period,
    previous: isPlaceholderData ? null : previous?.stats,
  };
  const [exporting, setExporting] = useState(false);

  const exportPdf = async () => {
    setExporting(true);
    try {
      const { exportDashboardToPDF } = await import('../utils/pdfExport');
      await exportDashboardToPDF(stats, chartData, recentBets, currency, {
        period,
        pendingBets,
        userName: user?.name,
      });
      toast.success(hidden ? 'PDF eksportert med beløp' : 'PDF eksportert');
    } catch {
      toast.error('Kunne ikke eksportere PDF');
    } finally {
      setExporting(false);
    }
  };

  const header = (
    <PageHeader
      title="Oversikt"
      testId="dashboard-title"
      action={
        <>
          <DashboardEditor layout={layout} onSave={saveLayout} />
          <Button
            variant="secondary"
            disabled={!stats || exporting || isPlaceholderData}
            onClick={exportPdf}
            data-testid="export-pdf-btn"
            aria-label="Eksporter PDF"
            className="max-sm:w-9 max-sm:px-0"
          >
            <FileDown />
            <span className="hidden sm:inline">{exporting ? 'Eksporterer…' : 'Eksporter PDF'}</span>
          </Button>
          <Button asChild className="hidden lg:inline-flex">
            <Link to="/bets?new=1">
              <Plus />
              Nytt spill
            </Link>
          </Button>
        </>
      }
    >
      <Segmented
        label="Periode"
        options={PERIODS}
        value={period}
        onChange={(value) => setSearch({ period: value }, { replace: true })}
        className="max-sm:order-last max-sm:w-full max-sm:[&>button]:flex-1"
      />
    </PageHeader>
  );

  let content;
  if (isPending) {
    content = (
      <div className="space-y-5" aria-busy="true" aria-label="Laster oversikt">
        {layout.order.map((id) =>
          id === 'summary' ? (
            <div key={id} className="grid gap-4 md:grid-cols-[1fr_30%]">
              <div className="skeleton h-[536px]" />
              <div className="skeleton min-h-72" />
            </div>
          ) : (
            <div key={id} className={id === 'metrics' ? 'skeleton h-28' : 'skeleton h-96'} />
          )
        )}
      </div>
    );
  } else if (!stats) {
    content = <LoadError title="Kunne ikke laste oversikten" retry={refetch} />;
  } else if (!recentBets.length && !stats.total_bets && !pendingBets.length) {
    content = (
      <Panel>
        <EmptyState
          icon={Inbox}
          title="Ingen spill ennå"
          description="Registrer ditt første spill eller importer spillhistorikken din for å se resultatene her."
          action={
            <Button variant="secondary" asChild>
              <Link to="/settings#import">Importer spill</Link>
            </Button>
          }
        />
      </Panel>
    );
  } else {
    const sections = {
      summary: (
        <div
          aria-busy={isPlaceholderData}
          className="report-grid grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(252px,30%)] xl:gap-5"
        >
          <ChartPreview key={summaryProps.period}>
            <Results
              {...summaryProps}
              chartData={chartData}
              previousChart={!isPlaceholderData && previous?.chart}
              compare={compare}
              onCompare={() => setCompare(!compare)}
            />
          </ChartPreview>
          <Panel aria-labelledby="outcome-title" className="flex min-w-0 flex-col p-5">
            <SectionHeader
              id="outcome-title"
              title="Utfall"
              action={<span className="text-xs text-text-muted">Siste {summaryProps.period} dager</span>}
            />
            <OutcomeBar
              className="mt-4 flex flex-1 flex-col justify-evenly gap-4 min-[380px]:max-md:flex-row min-[380px]:max-md:items-center min-[380px]:max-md:gap-5"
              items={outcomeItems(stats)}
              linkFor={(item) => betsPath({ period: summaryProps.period, status: item.key })}
              testId="dashboard-outcomes"
            >
              <Link
                to={betsPath({ period: summaryProps.period })}
                data-testid="total-bets-card"
                className="group rounded text-center"
              >
                <span className="block font-heading text-3xl font-bold group-hover:text-primary figure">
                  {stats.total_bets || 0}
                </span>
                <span className="text-xs text-text-secondary">Spill totalt</span>
              </Link>
            </OutcomeBar>
            <FormGuide form={stats.recent_form} recent={recentBets} period={summaryProps.period} />
          </Panel>
        </div>
      ),
      metrics: <DashboardMetrics {...summaryProps} metrics={layout.metrics} />,
      tickets: (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <RecentBets bets={recentBets} currency={currency} onOpen={setDetailBet} />
          <ExposurePanel bets={pendingBets} currency={currency} onOpen={setDetailBet} />
        </div>
      ),
    };
    content = layout.order.map((id) => <Fragment key={id}>{sections[id]}</Fragment>);
  }

  return (
    <div className="space-y-4 xl:space-y-5">
      {header}
      {content}
      <BetTicketDialog
        bet={fullDetailBet || detailBet}
        mode="view"
        open={Boolean(detailBet)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDetailBet(null);
        }}
        currency={currency}
      />
    </div>
  );
}
