import * as Dialog from '@radix-ui/react-dialog';
import { CornerDownLeft, Search, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { Kbd } from './ds/Section';

function SearchResults({ actions, onSelect }) {
  const [input, setInput] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();
  const term = input.trim().toLowerCase();
  const results = actions.filter(({ label, page }) => label.toLowerCase().includes(term) || page.includes(term));
  if (term) {
    results.push({
      page: 'search',
      label: `Søk etter «${input.trim()}» i spill`,
      icon: Search,
      to: `/bets?${new URLSearchParams({ q: input.trim() })}`,
    });
  }

  function handleKey(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      onSelect(results[active]);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = (active + (event.key === 'ArrowUp' ? -1 : 1) + results.length) % results.length;
      setActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView?.({ block: 'nearest' });
    }
  }

  return (
    <>
      <div className="flex items-center gap-3 border-b border-hairline px-4 py-2">
        <Search className="h-5 w-5 shrink-0 text-text-muted" aria-hidden="true" />
        <input
          type="search"
          role="combobox"
          aria-label="Søk i spill eller gå til en side"
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-activedescendant={`${listId}-${active}`}
          autoComplete="off"
          className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-text-muted focus-visible:outline-none"
          placeholder="Søk i spill eller gå til …"
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setActive(0);
          }}
          onKeyDown={handleKey}
        />
        <Dialog.Close
          className="-mr-2 grid h-10 w-10 place-items-center rounded-lg text-text-muted hover:bg-elevated hover:text-text-primary"
          aria-label="Lukk søk"
        >
          <X className="h-5 w-5" />
        </Dialog.Close>
      </div>
      <div role="listbox" aria-label="Snarveier" id={listId} className="min-h-0 overflow-y-auto overscroll-contain p-2">
        {results.map(({ label, page, icon: Icon }, index) => (
          <button
            key={page}
            id={`${listId}-${index}`}
            type="button"
            tabIndex={-1}
            role="option"
            aria-selected={active === index}
            onPointerMove={() => setActive(index)}
            onClick={() => onSelect(results[index])}
            className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-text-secondary aria-selected:bg-primary/10 aria-selected:text-primary-strong"
          >
            <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
            <span className="truncate">{label}</span>
            {active === index && <CornerDownLeft className="ml-auto h-4 w-4 shrink-0" aria-hidden="true" />}
          </button>
        ))}
      </div>
      <div className="hidden items-center gap-2 border-t border-hairline px-5 py-3 text-xs text-text-muted sm:flex">
        <Kbd>↑</Kbd>
        <Kbd>↓</Kbd> Velg
        <span className="ml-2">
          <Kbd>Enter</Kbd>
        </span>{' '}
        Åpne
        <span className="ml-auto">
          <Kbd>Esc</Kbd>
        </span>{' '}
        Lukk
      </div>
    </>
  );
}

export default function QuickSearch({ actions, compact = false }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const previousFocus = useRef(null);
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';

  useEffect(() => {
    function onShortcut(event) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.altKey ||
        event.shiftKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== 'k'
      )
        return;
      if (!open && document.querySelector('[role="dialog"][data-state="open"]')) return;
      event.preventDefault();
      if (!open) previousFocus.current = document.activeElement;
      setOpen(!open);
    }
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label="Hurtigsøk"
        aria-keyshortcuts="Control+k Meta+k"
        title={`Hurtigsøk (${shortcut})`}
        className={cn(
          'flex h-10 items-center gap-2 rounded-lg text-sm font-medium text-text-secondary transition-colors hover:bg-elevated hover:text-text-primary',
          compact ? 'w-10 justify-center' : 'w-full border border-border bg-surface px-3'
        )}
      >
        <Search className="h-[18px] w-[18px]" aria-hidden="true" />
        {!compact && (
          <>
            <span className="mr-auto">Hurtigsøk</span>
            <Kbd>{shortcut}</Kbd>
          </>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/55 data-[state=open]:animate-in data-[state=open]:fade-in" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            const previous = previousFocus.current;
            previousFocus.current = null;
            if (document.querySelector('[role="dialog"][data-state="open"]')) {
              event.preventDefault();
              return;
            }
            if (previous?.isConnected && previous !== document.body) {
              event.preventDefault();
              previous.focus({ preventScroll: true });
            }
          }}
          className="fixed inset-x-3 top-[5dvh] z-[101] mx-auto flex max-h-[85dvh] max-w-lg flex-col overflow-hidden rounded-xl border border-border bg-surface text-text-primary shadow-popover duration-150 data-[state=open]:animate-in data-[state=open]:fade-in data-[state=open]:zoom-in-[0.98] sm:top-[15dvh] sm:max-h-[75dvh]"
        >
          <Dialog.Title className="sr-only">Hurtigsøk</Dialog.Title>
          <SearchResults
            actions={actions}
            onSelect={({ to, page }) => {
              setOpen(false);
              navigate(to || `/${page}`);
            }}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
