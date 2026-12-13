import * as Dialog from '@radix-ui/react-dialog';
import {
  CalendarDays,
  ChartNoAxesColumn,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Star,
  Tickets,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { preloadPage } from '../lib/pageLoaders';
import { cn } from '../lib/utils';
import BrandMark from './BrandMark';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';

const PAGES = [
  ['dashboard', LayoutDashboard, 'Oversikt'],
  ['bets', Tickets, 'Spill'],
  ['calendar', CalendarDays, 'Kalender'],
  ['analytics', ChartNoAxesColumn, 'Analyse'],
  ['favorites', Star, 'Favoritter'],
];

function Brand({ onClick }) {
  return (
    <Link to="/dashboard" onClick={onClick} className="brand-lockup inline-flex items-center gap-2 rounded-md">
      <BrandMark />
      Bet-Tracker
    </Link>
  );
}

function NavItem({ page, icon: Icon, label, onClick }) {
  return (
    <NavLink
      to={`/${page}`}
      data-testid={`nav-${page}`}
      onFocus={() => preloadPage(page)}
      onPointerDown={() => preloadPage(page)}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
          isActive
            ? cn('text-primary-strong', page === 'settings' && 'bg-primary/10')
            : 'text-text-secondary hover:bg-elevated/70 hover:text-text-primary'
        )
      }
    >
      <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} aria-hidden="true" />
      {label}
    </NavLink>
  );
}

function MenuContent({ user, close }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const current = PAGES.findIndex(([page]) => pathname === `/${page}`);

  return (
    <>
      <div className="flex items-center justify-between px-5 py-6">
        <Brand onClick={close} />
        {close && (
          <Dialog.Close
            className="grid h-10 w-10 place-items-center rounded-lg hover:bg-elevated"
            aria-label="Lukk meny"
          >
            <X className="h-5 w-5" />
          </Dialog.Close>
        )}
      </div>
      <nav className="relative flex flex-1 flex-col gap-1 px-3 pt-2" aria-label="Sider">
        <span
          aria-hidden="true"
          className="nav-track"
          style={{ transform: `translateY(${Math.max(current, 0) * 3}rem)`, opacity: current < 0 ? 0 : 1 }}
        />
        {PAGES.map(([page, icon, label]) => (
          <NavItem key={page} page={page} icon={icon} label={label} onClick={close} />
        ))}
      </nav>
      <div className="space-y-3 px-3 pb-3 pt-8">
        <NavItem page="settings" icon={Settings} label="Innstillinger" onClick={close} />
        <div className="flex items-center gap-2.5 border-t border-hairline py-3 pl-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={user?.picture} alt="" />
            <AvatarFallback className="bg-elevated text-xs font-semibold text-text-primary">
              {user?.name?.charAt(0) || 'B'}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium">{user?.name || 'Bruker'}</p>
            <p className="truncate text-xs text-text-muted" title={user?.email}>
              {user?.email}
            </p>
          </div>
          <button
            data-testid="logout-btn"
            type="button"
            onClick={async () => {
              await logout();
              navigate('/login', { replace: true });
            }}
            aria-label="Logg ut"
            title="Logg ut"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-text-secondary transition-colors hover:bg-elevated hover:text-text-primary"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );
}

export default function Sidebar({ user }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const close = () => setOpen(false);
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, [open]);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 hidden w-56 flex-col overflow-y-auto border-r border-hairline bg-sunken lg:flex">
        <MenuContent user={user} />
      </aside>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-hairline bg-sunken px-4 sm:px-6 lg:hidden">
        <Brand />
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger
            className="-mr-2 grid h-11 w-11 place-items-center rounded-lg hover:bg-elevated"
            aria-label="Åpne meny"
          >
            <Menu className="h-5 w-5" />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/60 data-[state=open]:animate-in data-[state=open]:fade-in" />
            <Dialog.Content
              aria-describedby={undefined}
              className="fixed inset-y-0 right-0 z-50 flex w-72 max-w-[90vw] flex-col overflow-y-auto border-l border-hairline bg-sunken shadow-popover duration-200 data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right"
            >
              <Dialog.Title className="sr-only">Hovedmeny</Dialog.Title>
              <MenuContent user={user} close={() => setOpen(false)} />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </header>
    </>
  );
}
