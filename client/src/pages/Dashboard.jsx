import { useCallback, useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, readError } from '@/api/client';
import { Change } from '@/components/Change';
import { MarginChart } from '@/components/MarginChart';
import { PriceHistory } from '@/components/PriceHistory';
import { PriceNotice } from '@/components/PriceNotice';
import { RiskBadge } from '@/components/RiskBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';
import { formatMargin, formatMoney, METALS } from '@/lib/format';
import { cn } from '@/lib/utils';

const HORIZON = 30;
const MAX_BARS = 8;
const MAX_ADVICE = 3;

function Tile({ label, value, note, className }) {
  return (
    <Card className={cn('p-5', className)}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      <div className="mt-1 text-xs text-muted-foreground">{note}</div>
    </Card>
  );
}

function MoreLink({ to, children }) {
  return <Link to={to} className="inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">{children}<ArrowRight className="size-3.5" aria-hidden="true" /></Link>;
}

function Advice({ insights }) {
  const isAi = insights.generatedBy === 'ai';
  return (
    <Card className="mt-6 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted-foreground">{isAi ? 'Written by Gemini' : 'Standard summary, not AI'}</p>
        <MoreLink to="/insights">{isAi || insights.aiStatus === 'not_configured' ? 'All insights' : 'Get AI insights'}</MoreLink>
      </div>
      <h2 className="mt-2 max-w-3xl text-lg leading-snug font-semibold text-balance">{insights.headline}</h2>
      {insights.products.length > 0 && (
        <ul className="mt-4 divide-y border-t">
          {insights.products.slice(0, MAX_ADVICE).map((product) => (
            <li key={product.id} className="grid gap-x-6 gap-y-2 py-3.5 text-sm md:grid-cols-[14rem_6.5rem_1fr]">
              <span className="font-medium break-words">{product.name}</span>
              <span><RiskBadge status={product.status} /></span>
              <span>{product.action}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // Each part loads on its own, so one failure does not empty the page.
  const load = useCallback(async () => {
    const params = { days: HORIZON };
    const results = await Promise.allSettled([api.get('/metal-prices'), api.get('/margins', { params }), api.get('/insights', { params })]);
    const [market, margins, insights] = results.map((result) => (result.status === 'fulfilled' ? result.value.data : null));
    const failure = results.find((result) => result.status === 'rejected');
    setData({ market, margins, insights });
    setError(failure ? readError(failure.reason).message : '');
  }, []);
  useEffect(() => { load(); }, [load]);

  const { market, margins, insights } = data ?? {};
  const summary = margins?.summary;
  const atRisk = summary ? summary.critical + summary.warning : 0;
  const lowest = (margins?.items ?? []).filter((item) => item.projected)
    .toSorted((a, b) => Number(a.projected.marginPct) - Number(b.projected.marginPct)).slice(0, MAX_BARS);

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="mt-1 text-sm text-muted-foreground">{user.business.name} today, and what the next {HORIZON} days could mean.</p>
      {margins && <PriceNotice isMock={margins.isMock} isStale={margins.isStale} />}
      {!data && <p className="mt-6 text-sm text-muted-foreground">Loading your dashboard…</p>}
      {error && <Card className="mt-6 flex flex-wrap items-center justify-between gap-4 p-5 text-sm"><p role="alert">Some figures are missing. {error}</p><Button variant="outline" size="sm" onClick={load}>Try again</Button></Card>}

      {data && <>
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
          {market?.metals.map((price) => (
            <Tile key={price.metal} label={`Pure ${METALS[price.metal].toLowerCase()}, per gram`} value={formatMoney(price.domesticPerGram)} note={<span className="flex items-center gap-1.5"><Change value={price.changes.day} /> 1 day</span>} />
          ))}
          {summary && <>
            <Tile label="Products" value={summary.total} note="Registered" />
            <Tile label="Average projected margin" value={summary.averageProjectedMarginPct ? formatMargin(summary.averageProjectedMarginPct) : '–'} note={`In ${HORIZON} days`} />
            <Tile className="col-span-2 lg:col-span-1" label="Products at risk" value={<span className={cn(summary.critical > 0 && 'text-destructive')}>{atRisk}</span>} note={`${summary.critical} critical, ${summary.warning} warning`} />
          </>}
        </div>

        {summary?.total === 0 && (
          <Card className="mt-6 flex flex-col items-start gap-4 p-5 sm:p-6">
            <div><h2 className="text-lg font-semibold">Add your first product</h2><p className="mt-1 text-sm text-muted-foreground">Enter a piece’s weight, costs and selling price to see its margin and risk.</p></div>
            <Button asChild><Link to="/products">Go to products</Link></Button>
          </Card>
        )}
        {insights && summary?.total !== 0 && <Advice insights={insights} />}

        <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
          <PriceHistory compact dutyPct={user.business.importDutyPct} className="min-w-0" />
          {lowest.length > 0 && (
            <Card className="min-w-0 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h2 className="font-semibold">Projected margin by product</h2><p className="mt-0.5 text-sm text-muted-foreground">{summary.total > lowest.length ? `The ${lowest.length} lowest, in ${HORIZON} days` : `Lowest first, in ${HORIZON} days`}</p></div>
                <MoreLink to="/margins">All margins</MoreLink>
              </div>
              <div className="mt-5"><MarginChart items={lowest} /></div>
            </Card>
          )}
        </div>
        <p className="mt-5 text-xs text-muted-foreground">Projections are estimates, not guaranteed prices.</p>
      </>}
    </>
  );
}
