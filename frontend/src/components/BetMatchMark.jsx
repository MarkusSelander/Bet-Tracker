import { Activity, Layers3, Trophy } from 'lucide-react';
import { useState } from 'react';
import { logoSource, teamPair } from '../lib/betLedger';
import { cn } from '../lib/utils';

const COLORS = [
  'bg-primary/15 text-primary-strong',
  'bg-accent/15 text-accent',
  'bg-warning/15 text-warning',
  'bg-destructive/15 text-destructive-strong',
];

export function Badge({ src, name, league = false }) {
  const [failed, setFailed] = useState(null);
  const logo = logoSource(src);
  if (logo && failed !== logo) {
    return (
      <img
        src={logo}
        alt=""
        className="h-full w-full object-contain"
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(logo)}
      />
    );
  }
  if (league) return <Trophy className="h-full w-full" />;
  const letters =
    (name || '')
      .toLocaleUpperCase('nb-NO')
      .replace(/\b(FC|FK|AC)\b/g, '')
      .trim() ||
    name ||
    '–';
  const words = letters.split(/\s+/);
  const initials = words.length > 1 ? words[0][0] + words[1][0] : letters.slice(0, 2);
  const index = (letters.charCodeAt(0) + letters.length) % COLORS.length;
  return (
    <span
      className={cn(
        'grid h-full w-full place-items-center rounded-full text-[10px] font-bold tracking-tight',
        COLORS[index]
      )}
    >
      {initials}
    </span>
  );
}

export function BetLeague({ data, name }) {
  if (!name) return null;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-text-muted">
      <span className="h-3 w-3 shrink-0" aria-hidden="true">
        <Badge league src={data?.league_logo || data?.tournament_logo} />
      </span>
      <span className="truncate">{name}</span>
    </span>
  );
}

export default function BetMatchMark({ match, data, combo }) {
  const sides = teamPair(match);
  if (combo || !sides.length) {
    const Icon = combo ? Layers3 : Activity;
    return (
      <span
        className={cn(
          'grid h-9 w-9 shrink-0 place-items-center rounded-lg',
          combo ? 'bg-accent/10 text-accent' : 'bg-elevated text-text-secondary'
        )}
        aria-hidden="true"
      >
        <Icon className="h-5 w-5" />
      </span>
    );
  }
  return (
    <span className="relative block h-10 w-12 shrink-0" aria-hidden="true">
      <span className="absolute left-0 top-0 h-7 w-7 rounded-full bg-surface">
        <Badge name={sides[0]} src={data?.home_logo} />
      </span>
      <span className="absolute bottom-0 right-0 h-7 w-7 rounded-full bg-surface ring-2 ring-surface">
        <Badge name={sides[1]} src={data?.away_logo} />
      </span>
    </span>
  );
}
