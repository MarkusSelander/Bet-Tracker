import { CalendarRange, ChevronLeft, ChevronRight, FileDown, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useDisplay } from '../../contexts/DisplayContext';
import { reportFilters, settledBets } from '../../lib/analytics';
import { localDateKey } from '../../lib/calendar';
import { betsPath, chartQuery } from '../../lib/filters';
import { convertFromNok, formatPercent } from '../../lib/format';
import { useAnalyticsSummary } from '../../lib/queries';
import { curveSummary } from '../../lib/tone';
import Money from '../ds/Money';
import { LoadError, TextLink } from '../ds/Section';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Input } from '../ui/input';

function DownloadButton({ summary, currency, filters, periodLabel, userName, month, disabled }) {
  const { hidden } = useDisplay();
  const [busy, setBusy] = useState(false);
  const canConvert = convertFromNok(1, currency) !== null;

  async function download() {
    setBusy(true);
    if (hidden) toast.info('PDF-filen inneholder beløp selv om de er skjult på skjermen.');
    try {
      const { exportAnalyticsToPDF } = await import('../../utils/pdfExport');
      await exportAnalyticsToPDF(summary.stats, currency, {
        chartData: summary.chart,
        sportStats: summary.sports,
        leagueStats: summary.leagues,
        oddsRangeStats: summary.odds_range,
        bookieStats: summary.bookmakers,
        tipsterStats: summary.tipsters,
        ticketTypeStats: summary.ticket_types,
        periodLabel,
        sportLabel: [filters.sport || 'Alle sporter', filters.bookie, filters.tipster].filter(Boolean).join(' · '),
        userName,
        month,
      });
      toast.success('PDF eksportert');
    } catch {
      toast.error('Kunne ikke eksportere PDF');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      variant={month ? 'default' : 'secondary'}
      disabled={disabled || busy || !canConvert}
      title={!canConvert ? 'Venter på valutakurs eller enhetsverdi' : undefined}
      onClick={download}
      data-testid={month ? 'download-monthly-report' : 'export-analytics-pdf-btn'}
    >
      {busy ? <Loader2 className="animate-spin" /> : <FileDown />}
      {month ? 'Last ned PDF' : 'Eksporter PDF'}
    </Button>
  );
}

function ReportPreview({ month, filters, currency, userName }) {
  const selected = reportFilters(month, filters);
  const { data, isError, isPlaceholderData, isPending, refetch } = useAnalyticsSummary(chartQuery(selected));
  if (isError) return <LoadError title="Kunne ikke laste månedsrapporten" retry={refetch} />;
  if (isPending || isPlaceholderData)
    return <div className="skeleton h-52" role="status" aria-label="Laster rapport" />;
  const { stats, chart } = data || {};
  const label = new Date(`${month}-01T12:00:00`).toLocaleDateString('nb-NO', { month: 'long', year: 'numeric' });
  if (!stats?.total_bets)
    return <p className="py-10 text-center text-sm text-text-secondary">Ingen spill i {label} med disse filtrene.</p>;
  const metrics = [
    ['Nettoresultat', <Money key="result" value={stats.total_profit_loss} currency={currency} signed />],
    ['ROI', formatPercent(stats.roi, 1, { signed: true })],
    ['Oppgjort innsats', <Money key="stake" value={stats.total_stake} currency={currency} />],
    ['Treffprosent', formatPercent(stats.win_rate)],
    [
      'Største fall fra topp',
      <Money key="drawdown" value={curveSummary(chart).maxDrawdown} currency={currency} signed />,
    ],
    ['Oppgjorte spill', `${settledBets(stats)} av ${stats.total_bets}`],
  ];
  return (
    <>
      <dl
        className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-hairline bg-hairline"
        aria-live="polite"
      >
        {metrics.map(([name, value]) => (
          <div key={name} className="bg-surface-2 p-3">
            <dt className="text-xs text-text-secondary">{name}</dt>
            <dd className="mt-1 overflow-x-auto text-sm font-semibold figure sm:text-base">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TextLink to={betsPath(selected)}>Se månedens spill</TextLink>
        <DownloadButton
          summary={data}
          currency={currency}
          filters={selected}
          userName={userName}
          month={month}
          periodLabel={label}
        />
      </div>
    </>
  );
}

export default function AnalysisReports({ summary, filters, disabled, ...props }) {
  const [selection, setSelection] = useState(null);
  const month = selection ?? summary?.chart?.at(-1)?.date?.slice(0, 7) ?? localDateKey().slice(0, 7);
  const valid = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month);
  function moveMonth(offset) {
    const date = new Date(`${month}-01T12:00:00`);
    date.setMonth(date.getMonth() + offset);
    setSelection(localDateKey(date).slice(0, 7));
  }
  const filterNames = [filters.sport, filters.bookie, filters.tipster].filter(Boolean);
  return (
    <>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="secondary" data-testid="monthly-report" disabled={disabled}>
            <CalendarRange />
            Månedsrapport
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto p-4 sm:p-6">
          <DialogTitle className="pr-8">Månedsrapport</DialogTitle>
          <DialogDescription className="text-[13px]">
            {filterNames.length
              ? `Hele måneden med valgte filtre · ${filterNames.join(' · ')}`
              : 'Alle spill i den valgte kalendermåneden.'}
          </DialogDescription>
          <div className="flex items-center gap-2">
            <Button
              className="shrink-0"
              variant="secondary"
              size="icon"
              aria-label="Forrige rapportmåned"
              disabled={!valid || month === '1000-01'}
              onClick={() => moveMonth(-1)}
            >
              <ChevronLeft />
            </Button>
            <Input
              className="min-w-0"
              type="month"
              value={month}
              placeholder="ÅÅÅÅ-MM"
              aria-label="Rapportmåned"
              onChange={(event) => setSelection(event.target.value)}
            />
            <Button
              className="shrink-0"
              variant="secondary"
              size="icon"
              aria-label="Neste rapportmåned"
              disabled={!valid || month === '9999-12'}
              onClick={() => moveMonth(1)}
            >
              <ChevronRight />
            </Button>
          </div>
          {valid ? (
            <ReportPreview month={month} filters={filters} currency={props.currency} userName={props.userName} />
          ) : (
            <p className="text-sm text-text-secondary">Velg en måned og et år.</p>
          )}
        </DialogContent>
      </Dialog>
      <DownloadButton summary={summary} filters={filters} disabled={disabled || !summary?.stats} {...props} />
    </>
  );
}
