import { ArrowUpRight, Bookmark, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { presetKey, presetQuery, readPresets } from '../lib/betPresets';
import { parseFilters } from '../lib/filters';
import { STATUS_LABELS, TICKET_TYPE_LABELS } from '../lib/format';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';

function summary(query) {
  const f = parseFilters(query);
  const period = f.period === 'custom' ? `${f.from || '…'} – ${f.to || '…'}` : f.period && `${f.period} dager`;
  return [
    period,
    STATUS_LABELS[f.status],
    f.sport,
    f.bookie,
    f.tipster,
    f.league,
    TICKET_TYPE_LABELS[f.ticketType] || f.ticketType,
    f.oddsRange,
    f.q,
  ]
    .filter(Boolean)
    .join(' · ');
}

export default function BetSavedFilters({ user, filters, onApply }) {
  const key = presetKey(user);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const query = presetQuery(filters);
  const duplicate = items.some((item) => item.name.toLowerCase() === name.trim().toLowerCase());
  if (!key) return null;

  function persist(next) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setItems(next);
      return true;
    } catch {
      toast.error('Kunne ikke lagre filtrene i denne nettleseren.');
      return false;
    }
  }

  function save(event) {
    event.preventDefault();
    if (!query || duplicate || !name.trim()) return;
    if (persist([{ name: name.trim(), query }, ...items])) {
      toast.success('Filter lagret');
      setOpen(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setItems(readPresets(key));
          setName('');
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="secondary"
          aria-label="Lagrede filtre"
          title="Lagrede filtre"
          className="max-sm:w-10 max-sm:px-0"
          data-testid="saved-filters"
        >
          <Bookmark />
          <span className="hidden sm:inline">Lagrede filtre</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto p-5">
        <DialogHeader className="pr-5 text-left">
          <DialogTitle>Lagrede filtre</DialogTitle>
          <DialogDescription>Filtrene dine lagres på denne enheten.</DialogDescription>
        </DialogHeader>
        {query ? (
          <form onSubmit={save} className="space-y-2">
            <Label htmlFor="filter-name">Lagre aktive filtre</Label>
            <p className="break-words text-[13px] text-text-secondary">{summary(query)}</p>
            <div className="flex gap-2">
              <Input
                required
                id="filter-name"
                placeholder="Navn på filter"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Button type="submit" disabled={duplicate || !name.trim()}>
                Lagre
              </Button>
            </div>
            {duplicate && (
              <p role="alert" className="text-[13px] text-warning">
                Navnet er allerede i bruk.
              </p>
            )}
          </form>
        ) : (
          <p className="text-[13px] text-text-secondary">
            Velg filtre eller søk i spill for å lagre en ny kombinasjon.
          </p>
        )}
        {items.length > 0 && (
          <ul className="divide-y divide-hairline border-t border-hairline">
            {items.map((item) => (
              <li key={item.name} className="flex items-center gap-2 py-1">
                <button
                  type="button"
                  onClick={() => {
                    onApply(item.query);
                    setOpen(false);
                  }}
                  className="group min-w-0 flex-1 rounded-md py-2 text-left hover:text-primary"
                >
                  <span className="flex items-center gap-2 break-all text-sm font-semibold">
                    {item.name}
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-text-muted" />
                  </span>
                  <span className="block truncate text-[13px] text-text-secondary">{summary(item.query)}</span>
                </button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Slett filter ${item.name}`}
                  onClick={() => {
                    if (window.confirm(`Slette filteret «${item.name}»?`))
                      persist(items.filter((other) => other !== item));
                  }}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
