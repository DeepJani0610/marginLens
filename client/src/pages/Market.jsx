import { useCallback, useEffect, useState } from 'react';
import { api, readError } from '@/api/client';
import { Change } from '@/components/Change';
import { Field } from '@/components/Field';
import { PriceHistory } from '@/components/PriceHistory';
import { PriceNotice } from '@/components/PriceNotice';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';
import { formatMoment, formatMoney, METALS, PURITIES } from '@/lib/format';
import { cn } from '@/lib/utils';

const PERIODS = [['day', '1 day'], ['week', '7 days'], ['month', '30 days']];

function PriceCard({ price, dutyPct }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center gap-2 text-sm font-medium">
        <span className={cn('size-2.5 rounded-full', price.metal === 'GOLD' ? 'bg-gold' : 'bg-silver')} aria-hidden="true" />
        Pure {METALS[price.metal].toLowerCase()}
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight">{formatMoney(price.domesticPerGram)}<span className="text-base font-normal text-muted-foreground"> / g</span></p>
      <p className="mt-1 text-sm text-muted-foreground">Includes {Number(dutyPct)}% duty. {formatMoney(price.internationalPerGram)} before duty.</p>
      <dl className="mt-5 grid grid-cols-3 gap-3 border-t pt-4 text-sm">
        {PERIODS.map(([key, label]) => <div key={key}><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1"><Change value={price.changes[key]} /></dd></div>)}
      </dl>
      <dl className="mt-4 grid grid-cols-3 gap-3 border-t pt-4 text-sm">
        {Object.entries(price.purities).map(([key, value]) => <div key={key}><dt className="text-xs text-muted-foreground">{PURITIES[key]} per gram</dt><dd className="mt-1 font-medium tabular-nums">{formatMoney(value)}</dd></div>)}
      </dl>
      <p className="mt-4 text-xs text-muted-foreground">Updated {formatMoment(price.pricedAt)}, {price.isMock ? 'sample data' : price.source}</p>
    </Card>
  );
}

function DutySetting({ dutyPct, onSaved }) {
  const { updateBusiness } = useAuth();
  const [value, setValue] = useState(String(Number(dutyPct)));
  const [state, setState] = useState({ busy: false, error: '', saved: false });

  async function submit(event) {
    event.preventDefault();
    setState({ busy: true, error: '', saved: false });
    try {
      const { data } = await api.put('/business', { importDutyPct: value });
      updateBusiness(data.business);
      await onSaved();
      setState({ busy: false, error: '', saved: true });
    } catch (cause) {
      const { message, fields } = readError(cause);
      setState({ busy: false, error: fields.importDutyPct ?? message, saved: false });
    }
  }

  return (
    <Card className="mt-6 p-5 sm:p-6">
      <h2 className="font-semibold">Import duty</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Added to the international price to estimate what metal costs you in India. Change it when the government changes the rate; every margin updates.</p>
      <form onSubmit={submit} noValidate className="mt-4 flex items-start gap-3">
        <Field label="Duty (%)" className="w-40" inputMode="decimal" value={value} error={state.error} onChange={(e) => { setValue(e.target.value); setState({ busy: false, error: '', saved: false }); }} />
        <Button type="submit" variant="outline" className="mt-5" disabled={state.busy}>{state.busy ? 'Saving…' : 'Save duty'}</Button>
        <p role="status" className="mt-7 text-sm text-success">{state.saved && 'Saved'}</p>
      </form>
    </Card>
  );
}

export default function Market() {
  const [market, setMarket] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setMarket((await api.get('/metal-prices')).data);
      setError('');
    } catch (cause) {
      setError(readError(cause).message);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 5 * 60_000);
    return () => clearInterval(timer);
  }, [load]);

  const isMock = market?.metals.some((m) => m.isMock);
  const isStale = Boolean(market) && (Boolean(error) || market.metals.some((m) => m.isStale));

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Market</h1>
      <p className="mt-1 text-sm text-muted-foreground">What gold and silver cost today, how they have moved and where they may go.</p>
      <PriceNotice isMock={isMock} isStale={isStale} />
      {!market && (error
        ? <Card className="mt-6 flex flex-col items-center gap-4 px-6 py-16 text-sm"><p role="alert">{error}</p><Button variant="outline" onClick={load}>Try again</Button></Card>
        : <p className="mt-6 text-sm text-muted-foreground">Loading prices…</p>)}
      {market && <>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">{market.metals.map((price) => <PriceCard key={price.metal} price={price} dutyPct={market.importDutyPct} />)}</div>
        <PriceHistory className="mt-6" dutyPct={market.importDutyPct} />
        <DutySetting dutyPct={market.importDutyPct} onSaved={load} />
      </>}
    </>
  );
}
