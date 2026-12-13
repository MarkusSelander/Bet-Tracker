import { Copy, Download, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import PageHeader from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { useAuth } from '../contexts/AuthContext';
import { useDisplay } from '../contexts/DisplayContext';
import { fetchWithTimeout, getSessionToken } from '../lib/fetch';
import { useUsdRate } from '../lib/queries';
import { fetchJson, invalidateTrackerData } from '../lib/queryClient';

const JSON_HEADERS = { 'Content-Type': 'application/json' };

async function copyToken() {
  const token = getSessionToken();
  if (!token) {
    toast.error('Logg inn på nytt for å kopiere innloggingstokenet.');
    return;
  }
  try {
    await navigator.clipboard.writeText(token);
    toast.success('Lim inn tokenet i Chrome-utvidelsen.');
  } catch {
    toast.error('Kunne ikke kopiere tokenet.');
  }
}

function HistoryTransfer() {
  const [busy, setBusy] = useState('');
  const csv = useRef(null);
  const coolbet = useRef(null);
  const { hash } = useLocation();

  useEffect(() => {
    if (hash === '#import') document.getElementById('import')?.focus();
  }, [hash]);

  const { hidden } = useDisplay();

  async function download() {
    setBusy('export');
    try {
      const response = await fetchWithTimeout(`${process.env.REACT_APP_BACKEND_URL}/api/bets/export`, {}, 60000);
      if (!response.ok) throw new Error();
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = `bets_export_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(hidden ? 'CSV-filen inneholder beløp' : 'Spill eksportert');
    } catch {
      toast.error('Kunne ikke eksportere spill');
    } finally {
      setBusy('');
    }
  }

  async function upload(event, source) {
    const [file] = event.target.files;
    if (!file) return;
    event.target.value = '';
    setBusy(source);
    try {
      const text = await file.text();
      const json = source === 'coolbet';
      let payload = { csv_data: text };
      if (json) {
        const parsed = JSON.parse(text);
        const tickets = Array.isArray(parsed) ? parsed : parsed?.tickets;
        if (!Array.isArray(tickets) || !tickets.length) {
          toast.error('Fant ingen kuponger i filen.');
          return;
        }
        payload = { tickets };
      } else if (
        !text
          .split(/\r?\n/, 1)[0]
          .split(';')
          .some((field) => field.replaceAll('"', '') === 'GAME')
      ) {
        toast.error('Velg en CSV-fil med semikolon og kolonnen GAME.');
        return;
      }

      const result = await fetchJson(
        json ? '/api/bets/import/coolbet' : '/api/bets/import',
        {
          method: 'POST',
          headers: JSON_HEADERS,
          body: JSON.stringify(payload),
        },
        60000
      );
      toast.success(
        json
          ? `${result.imported} nye, ${result.updated} oppdaterte og ${result.skipped} hoppet over`
          : `Importerte ${result.imported} spill`
      );
      await invalidateTrackerData();
    } catch (error) {
      toast.error(error instanceof SyntaxError ? 'Ugyldig JSON-fil.' : 'Kunne ikke importere spill.');
    } finally {
      setBusy('');
    }
  }

  return (
    <section
      className="panel scroll-mt-20 divide-y divide-hairline px-5 sm:px-6"
      id="import"
      tabIndex={-1}
      aria-labelledby="data-title"
    >
      <h2 id="data-title" className="py-5 text-base font-bold">
        Spillhistorikk
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="min-w-0 flex-1 basis-64">
          <h3 className="text-sm font-medium">Importer fra CSV</h3>
          <p className="mt-1 text-[13px] text-text-secondary">Bruk semikolon mellom kolonnene.</p>
          <details className="mt-1 text-[13px] text-text-secondary">
            <summary className="w-fit cursor-pointer text-primary">Vis kolonner</summary>
            <p className="mt-2 break-words font-mono text-xs leading-5">
              DATE, TIME, GAME, BET, ODDS, STAKE, STATUS, RESULT, TIPSTER, SPORT, BOOKIE
            </p>
          </details>
        </div>
        <input ref={csv} type="file" accept=".csv" onChange={(event) => upload(event, 'csv')} hidden />
        <Button
          data-testid="import-btn"
          variant="secondary"
          onClick={() => csv.current.click()}
          disabled={Boolean(busy)}
        >
          <Upload />
          {busy === 'csv' ? 'Importerer…' : 'Importer CSV'}
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="min-w-0 flex-1 basis-64">
          <h3 className="text-sm font-medium">Importer fra Coolbet</h3>
          <p className="mt-1 text-[13px] text-text-secondary">
            Velg coolbet_bets.json fra sync.py. Kuponger med samme ID oppdateres.
          </p>
        </div>
        <input
          ref={coolbet}
          type="file"
          accept=".json,application/json"
          onChange={(event) => upload(event, 'coolbet')}
          hidden
        />
        <Button
          data-testid="import-coolbet-btn"
          variant="secondary"
          onClick={() => coolbet.current.click()}
          disabled={Boolean(busy)}
        >
          <Upload />
          {busy === 'coolbet' ? 'Importerer…' : 'Importer Coolbet JSON'}
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div>
          <h3 className="text-sm font-medium">Eksporter spill</h3>
          <p className="mt-1 text-[13px] text-text-secondary">Last ned alle spillene dine i én CSV-fil.</p>
        </div>
        <Button data-testid="export-btn" onClick={download} disabled={Boolean(busy)} variant="secondary">
          <Download />
          {busy === 'export' ? 'Eksporterer…' : 'Eksporter CSV'}
        </Button>
      </div>
    </section>
  );
}

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const { hidden } = useDisplay();
  const { data: fx } = useUsdRate(user?.currency);
  const currency = user?.currency || 'NOK';
  const [unitSize, setUnitSize] = useState(user?.unit_size ? String(user.unit_size) : '');
  const [saving, setSaving] = useState(false);

  async function savePreferences(patch) {
    setSaving(true);
    try {
      await fetchJson('/api/auth/currency', { method: 'PATCH', headers: JSON_HEADERS, body: JSON.stringify(patch) });
      updateUser(patch);
      toast.success(patch.currency ? 'Valuta oppdatert' : 'Enhet oppdatert');
    } catch {
      toast.error('Kunne ikke lagre endringen. Prøv igjen.');
    } finally {
      setSaving(false);
    }
  }

  function saveUnit(event) {
    event.preventDefault();
    const value = Number(unitSize.replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) {
      toast.error('Enhetsstørrelsen må være større enn 0.');
      return;
    }
    savePreferences({ unit_size: value });
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Innstillinger" testId="settings-title" />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.65fr)]">
        <section className="panel p-5 sm:p-6">
          <h2 className="mb-4 text-base font-bold">Konto</h2>
          <p className="break-words text-sm">{user?.name}</p>
          <p className="mt-1 break-words text-[13px] text-text-secondary">{user?.email}</p>
          <div className="mt-5 border-t border-hairline pt-5">
            <Label htmlFor="currency">Visningsvaluta</Label>
            <Select value={currency} disabled={saving} onValueChange={(value) => savePreferences({ currency: value })}>
              <SelectTrigger id="currency" className="mt-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NOK">NOK (kr)</SelectItem>
                <SelectItem value="USD">USD ($)</SelectItem>
                <SelectItem value="UNITS">Enheter (u)</SelectItem>
              </SelectContent>
            </Select>
            <p className="mt-2 text-[13px] text-text-secondary">
              {currency === 'USD'
                ? fx?.nok_per_usd
                  ? `1 $ = ${Number(fx.nok_per_usd).toLocaleString('nb-NO')} kr. Kursen oppdateres daglig.`
                  : 'Beløp i dollar vises når valutakursen er tilgjengelig.'
                : currency === 'UNITS'
                  ? 'Velg hvor mange kroner én enhet tilsvarer.'
                  : 'Innsats og resultat vises i norske kroner.'}
            </p>
            {currency === 'UNITS' && (
              <form onSubmit={saveUnit} className="mt-4" data-testid="unit-size-form">
                <Label htmlFor="unit-size">Kroner per enhet</Label>
                <div className="mt-2 flex items-center gap-2">
                  <Input
                    id="unit-size"
                    type={hidden ? 'password' : 'text'}
                    inputMode="decimal"
                    value={unitSize}
                    onChange={(event) => setUnitSize(event.target.value)}
                    placeholder="500"
                    data-testid="unit-size-input"
                    required
                  />
                  <Button type="submit" disabled={saving} data-testid="save-unit-btn">
                    {saving ? 'Lagrer…' : 'Lagre'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </section>
        <div className="space-y-5">
          <HistoryTransfer />
          <section className="panel p-5 sm:p-6">
            <h2 className="mb-2 text-base font-bold">Chrome-utvidelse</h2>
            <p className="mb-4 text-[13px] leading-5 text-text-secondary">
              Logg inn med Google i utvidelsen for å synkronisere spill fra Coolbet. Du kan også kopiere
              innloggingstokenet her og lime det inn i utvidelsen. Hold tokenet privat.
            </p>
            <Button type="button" variant="outline" onClick={copyToken}>
              <Copy />
              Kopier innloggingstoken
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}
