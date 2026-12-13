import { Check, CircleHelp, Clock3, Minus, X } from 'lucide-react';
import { legStatus, ticketProgress } from '../lib/betLedger';
import { formatLegKickoff, ticketLegKey, ticketViewLegs } from '../lib/betTicket';
import { cn } from '../lib/utils';
import BetMatchMark, { BetLeague } from './BetMatchMark';

const SIGNALS = {
  won: [Check, 'text-primary'],
  lost: [X, 'text-destructive'],
  push: [Minus, 'text-text-secondary'],
  cashed: [Check, 'text-warning'],
  pending: [Clock3, 'text-accent'],
  unknown: [CircleHelp, 'text-text-muted'],
};

export function BetProgress({ bet }) {
  const { count, settled, complete } = ticketProgress(bet);
  return (
    <span className="text-xs font-medium text-text-secondary figure">
      {complete ? `${settled} av ${count} avgjort` : `${settled} avgjort · ufullstendig kupong`}
    </span>
  );
}

export default function BetLegs({ bet }) {
  return (
    <ol className="divide-y divide-hairline text-[13px]" aria-label="Utvalg på kupongen">
      {ticketViewLegs(bet).map((leg, index) => {
        const { tone, label } = legStatus(leg.status);
        const [Icon, color] = SIGNALS[tone];
        const kickoff = formatLegKickoff(leg.start_time);
        return (
          <li key={ticketLegKey(leg, index)} className="flex items-center gap-3 py-3">
            <div className="hidden min-[420px]:block">
              <BetMatchMark match={leg.match} data={leg} />
            </div>
            <div className="min-w-0 flex-1 break-words">
              {(leg.league || kickoff || leg.sport) && (
                <div className="mb-1 flex flex-wrap items-center gap-x-2 text-xs text-text-muted">
                  {kickoff && <span>{kickoff}</span>}
                  <BetLeague name={leg.league} data={leg} />
                  {leg.sport && <span>{leg.sport}</span>}
                </div>
              )}
              <p className="font-semibold text-text-primary">{leg.match || `Utvalg ${index + 1}`}</p>
              <p className="text-text-secondary">{[leg.market, leg.outcome].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className={cn('inline-flex items-center gap-1 text-xs font-semibold', color)}>
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </span>
              {Number(leg.odds) > 0 && (
                <span className="text-text-secondary figure">{Number(leg.odds).toFixed(2)}</span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
