import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, readError } from '@/api/client';
import { Choice } from '@/components/Choice';
import { PriceNotice } from '@/components/PriceNotice';
import { RiskBadge, RISKS } from '@/components/RiskBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatMoney, formatMargin, formatPoints, formatRupees, METALS, PURITIES } from '@/lib/format';
import { cn } from '@/lib/utils';

const HORIZONS = [[7, '7 days'], [15, '15 days'], [30, '30 days']];
const SEVERITY = { CRITICAL: 0, WARNING: 1, HEALTHY: 2 };
const REASONS = {
  BELOW_MINIMUM: 'Below your minimum',
  BELOW_TARGET: 'Below your target',
  RANGE_BELOW_MINIMUM: 'Below minimum if prices rise',
};
const COLUMNS = ['Replacement cost', 'Margin now', 'Projected margin', 'If prices rise', 'Price for target'];

const bySeverity = (a, b) => (SEVERITY[a.risk?.status] ?? 3) - (SEVERITY[b.risk?.status] ?? 3)
  || Number(a.projected?.marginPct ?? 0) - Number(b.projected?.marginPct ?? 0);

function Tile({ label, value, accent, active, onClick }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={cn('flex flex-col justify-start rounded-xl border bg-card p-5 text-left shadow-sm outline-none hover:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50', active && 'border-primary ring-1 ring-primary')}>
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={cn('mt-1 block text-3xl font-semibold', value > 0 && accent)}>{value}</span>
    </button>
  );
}

function Row({ item: { product, current, projected, worstCase, marginChange, risk } }) {
  const needsHigherPrice = projected && Number(projected.suggestedPrice) > Number(product.sellingPrice);
  return (
    <tr className="hover:bg-muted/50">
      <td className="max-w-60 px-5 py-3.5">
        <p className="truncate font-medium" title={product.name}>{product.name}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{METALS[product.metal]} {PURITIES[product.purity]}, sells at {formatMoney(product.sellingPrice)}</p>
      </td>
      <td className="px-3">
        {risk ? <><RiskBadge status={risk.status} /><p className="mt-1 text-xs text-muted-foreground">{REASONS[risk.reason] ?? 'On target'}</p></> : <span className="text-muted-foreground">No estimate</span>}
      </td>
      <td className="px-3 text-right tabular-nums">
        <p>{formatRupees(current.replacementCost)}</p>
        {projected && <p className="text-xs text-muted-foreground">{formatRupees(projected.replacementCost)} projected</p>}
      </td>
      <td className="px-3 text-right tabular-nums">{formatMargin(current.marginPct)}</td>
      <td className="px-3 text-right tabular-nums">
        {projected ? <><p className="font-medium">{formatMargin(projected.marginPct)}</p><p className="text-xs text-muted-foreground">{formatPoints(marginChange)}</p></> : '–'}
      </td>
      <td className="px-3 text-right tabular-nums">{worstCase ? formatMargin(worstCase.marginPct) : '–'}</td>
      <td className="px-5 text-right tabular-nums">
        {!projected && '–'}
        {needsHigherPrice && <><p className="font-medium">{formatRupees(projected.suggestedPrice)}</p><p className="text-xs text-muted-foreground">+{formatRupees(Number(projected.suggestedPrice) - Number(product.sellingPrice))}</p></>}
        {projected && !needsHigherPrice && <span className="whitespace-nowrap text-muted-foreground">Price is enough</span>}
      </td>
    </tr>
  );
}

export default function MarginAnalysis() {
  const [days, setDays] = useState(30);
  const [status, setStatus] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let isCurrent = true;
    api.get('/margins', { params: { days } })
      .then((response) => { if (isCurrent) { setData(response.data); setError(''); } })
      .catch((cause) => { if (isCurrent) { setData(null); setError(readError(cause).message); } });
    return () => { isCurrent = false; };
  }, [days, attempt]);

  const items = (data?.items ?? []).filter((item) => !status || item.risk?.status === status).toSorted(bySeverity);

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Margin analysis</h1>
          <p className="mt-1 text-sm text-muted-foreground">Which pieces may stop earning enough, and the price that fixes it.</p>
        </div>
        <Choice label="Look ahead" options={HORIZONS} value={days} onChange={setDays} />
      </header>
      {data && <PriceNotice isMock={data.isMock} isStale={data.isStale} />}
      {error && <Card className="mt-6 flex flex-col items-center gap-4 px-6 py-16 text-sm"><p role="alert">{error}</p><Button variant="outline" onClick={retry}>Try again</Button></Card>}
      {!data && !error && <p className="mt-6 text-sm text-muted-foreground">Calculating margins…</p>}
      {data?.items.length === 0 && <Card className="mt-6 flex flex-col items-center gap-4 px-6 py-16 text-sm text-muted-foreground"><p>Add a product to see its margin.</p><Button asChild><Link to="/products">Go to products</Link></Button></Card>}
      {data?.items.length > 0 && <>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Object.entries(RISKS).map(([key, { label, accent }]) => (
            <Tile key={key} label={label} value={data.summary[key.toLowerCase()]} accent={accent} active={status === key} onClick={() => setStatus(status === key ? null : key)} />
          ))}
          <Card className="p-5"><p className="text-sm text-muted-foreground">Average projected margin</p><p className="mt-1 text-3xl font-semibold">{data.summary.averageProjectedMarginPct ? formatMargin(data.summary.averageProjectedMarginPct) : '–'}</p></Card>
        </div>
        {data.summary.unavailable > 0 && <p className="mt-4 text-sm text-muted-foreground">{data.summary.unavailable} without an estimate: at least 30 days of price history are needed.</p>}
        <Card className="mt-6 overflow-hidden">
          {items.length === 0
            ? <div className="flex flex-col items-center gap-4 px-6 py-14 text-sm text-muted-foreground"><p>No {RISKS[status].label.toLowerCase()} products in the next {data.horizonDays} days.</p><Button variant="outline" onClick={() => setStatus(null)}>Show all</Button></div>
            : <div className="relative overflow-x-auto">
              <table className="w-full min-w-[900px] text-sm">
                <thead><tr className="border-b text-left text-xs text-muted-foreground"><th className="px-5 py-3 font-medium">Product</th><th className="px-3 py-3 font-medium">Status in {data.horizonDays} days</th>{COLUMNS.map((name) => <th key={name} className="px-3 py-3 text-right font-medium last:px-5">{name}</th>)}</tr></thead>
                <tbody className="divide-y">{items.map((item) => <Row key={item.product.id} item={item} />)}</tbody>
              </table>
            </div>}
        </Card>
        <p className="mt-4 max-w-3xl text-xs text-muted-foreground">Replacement cost is what the piece would cost to make at today’s metal price, not what you originally paid. “If prices rise” uses the top of the likely price range. Projections are estimates, not guaranteed prices.</p>
      </>}
    </>
  );
}
