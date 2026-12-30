import { useEffect, useState } from 'react';
import { api, readError } from '@/api/client';
import { Change } from '@/components/Change';
import { Choice } from '@/components/Choice';
import { PriceChart } from '@/components/PriceChart';
import { Card } from '@/components/ui/card';
import { formatFullDate, formatMoney, formatRupees, METALS } from '@/lib/format';
import { cn } from '@/lib/utils';

const RANGES = [30, 90, 180];

function Outlook({ forecast }) {
  if (!forecast) return null;
  if (!forecast.horizons) return <p className="mt-6 border-t pt-5 text-sm text-muted-foreground">Estimates need at least 30 days of price history.</p>;
  return (
    <div className="mt-6 border-t pt-5">
      <h3 className="text-sm font-semibold">Price estimates</h3>
      <dl className="mt-3 grid gap-5 sm:grid-cols-3">
        {forecast.horizons.map((h) => (
          <div key={h.horizonDays}>
            <dt className="text-xs text-muted-foreground">In {h.horizonDays} days</dt>
            <dd className="mt-1">
              <span className="text-lg font-semibold tabular-nums">{formatRupees(h.low)} to {formatRupees(h.high)}</span>
              <span className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">Middle estimate {formatRupees(h.estimate)} <Change value={h.changePct} /></span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 max-w-3xl text-xs text-muted-foreground">Calculated from the last 90 days of prices. These are estimates, not guaranteed prices: news, currency moves or duty changes can push the price outside the range.</p>
    </div>
  );
}

/** compact shows only the chart, for the dashboard. */
export function PriceHistory({ dutyPct, compact = false, className }) {
  const [metal, setMetal] = useState('GOLD');
  const [days, setDays] = useState(90);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    Promise.all([api.get('/metal-prices/history', { params: { metal, days } }), api.get('/forecasts')])
      .then(([history, forecasts]) => {
        if (!isCurrent) return;
        setResult({ ...history.data, forecast: forecasts.data.metals.find((m) => m.metal === metal) });
        setError('');
      })
      .catch((cause) => { if (isCurrent) setError(readError(cause).message); });
    return () => { isCurrent = false; };
  }, [metal, days, dutyPct]);

  return (
    <Card className={cn('p-5 sm:p-6', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{METALS[result?.metal ?? metal]} price per gram</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Today’s {Number(dutyPct)}% duty applied to every day</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Choice label="Metal" options={Object.entries(METALS)} value={metal} onChange={setMetal} />
          {!compact && <Choice label="Period" options={RANGES.map((n) => [n, `${n} days`])} value={days} onChange={setDays} />}
        </div>
      </div>
      <div className="mt-5">
        {error && <p role="alert" className="py-16 text-center text-sm text-destructive">{error}</p>}
        {!error && !result && <p className="py-28 text-center text-sm text-muted-foreground">Loading price history…</p>}
        {!error && result && (result.points.length < 2
          ? <p className="py-28 text-center text-sm text-muted-foreground">Price history is still loading. Check back in a minute.</p>
          : <>
            <PriceChart metal={result.metal} points={result.points} horizons={result.forecast?.horizons} />
            {!compact && <details className="mt-4 text-sm">
              <summary className="cursor-pointer text-muted-foreground">Show as a table</summary>
              <div className="relative mt-3 max-h-64 overflow-auto rounded-md border">
                <table className="w-full">
                  <thead className="sticky top-0 bg-muted text-left text-xs"><tr><th className="px-3 py-2 font-medium">Date</th><th className="px-3 py-2 text-right font-medium">With duty</th><th className="px-3 py-2 text-right font-medium">Before duty</th></tr></thead>
                  <tbody className="divide-y tabular-nums">{result.points.toReversed().map((p) => <tr key={p.date}><td className="px-3 py-1.5">{formatFullDate(p.date)}</td><td className="px-3 text-right">{formatMoney(p.domestic)}</td><td className="px-3 text-right">{formatMoney(p.international)}</td></tr>)}</tbody>
                </table>
              </div>
            </details>}
            {!compact && <Outlook forecast={result.forecast} />}
          </>)}
      </div>
    </Card>
  );
}
