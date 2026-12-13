import { ArrowDown, ArrowUp, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_LAYOUT, METRICS, SECTIONS } from '../lib/dashboard';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';

export default function DashboardEditor({ layout, onSave }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(layout);
  const { order, metrics } = draft;
  function move(index, offset) {
    const next = [...order];
    next.splice(index + offset, 0, ...next.splice(index, 1));
    setDraft({ ...draft, order: next });
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (value) setDraft(layout);
        setOpen(value);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary" className="w-9 px-0" aria-label="Tilpass oversikten" title="Tilpass oversikten">
          <SlidersHorizontal />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto p-5">
        <DialogHeader>
          <DialogTitle>Tilpass oversikten</DialogTitle>
          <DialogDescription>Flytt seksjonene opp eller ned. Oppsettet lagres i denne nettleseren.</DialogDescription>
        </DialogHeader>
        <ol className="divide-y divide-hairline border-y border-hairline">
          {order.map((id, i) => (
            <li key={id} className="flex items-center py-1 text-sm">
              <span className="mr-3 font-heading text-text-muted figure">0{i + 1}</span>
              <span className="mr-auto">{SECTIONS[id]}</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => move(i, -1)}
                disabled={!i}
                aria-label={`Flytt ${SECTIONS[id]} opp`}
              >
                <ArrowUp />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => move(i, 1)}
                disabled={i === order.length - 1}
                aria-label={`Flytt ${SECTIONS[id]} ned`}
              >
                <ArrowDown />
              </Button>
            </li>
          ))}
        </ol>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">
            Nøkkeltall <span className="ml-1 text-text-muted">{metrics.length} av 4</span>
          </legend>
          <div className="grid gap-x-3 min-[430px]:grid-cols-2">
            {Object.entries(METRICS).map(([id, label]) => {
              const checked = metrics.includes(id);
              return (
                <label
                  key={id}
                  className="flex min-h-10 cursor-pointer items-center gap-2 text-sm has-[:disabled]:text-text-muted"
                >
                  <input
                    className="size-4 accent-primary"
                    type="checkbox"
                    checked={checked}
                    disabled={checked ? metrics.length === 1 : metrics.length === 4}
                    onChange={() =>
                      setDraft({ ...draft, metrics: checked ? metrics.filter((key) => key !== id) : [...metrics, id] })
                    }
                  />
                  {label}
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="flex justify-between">
          <Button variant="ghost" onClick={() => setDraft(DEFAULT_LAYOUT)}>
            Nullstill
          </Button>
          <Button
            onClick={() => {
              onSave(draft);
              setOpen(false);
            }}
          >
            Lagre oppsett
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
