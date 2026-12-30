import { useEffect, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, readError } from '@/api/client';
import { Choice } from '@/components/Choice';
import { PriceNotice } from '@/components/PriceNotice';
import { RiskBadge } from '@/components/RiskBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatMargin, formatMoment, formatMoney, formatRupees, METALS, PURITIES } from '@/lib/format';

const HORIZONS = [[7, '7 days'], [15, '15 days'], [30, '30 days']];

function Figure({ label, children }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-0.5 font-medium tabular-nums">{children}</dd></div>;
}

function ProductInsight({ product }) {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold break-words">{product.name}</h3>
          <p className="text-xs text-muted-foreground">{METALS[product.metal]} {PURITIES[product.purity]}</p>
        </div>
        <RiskBadge status={product.status} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-4 border-y py-4 text-sm sm:grid-cols-4">
        <Figure label="Margin now">{formatMargin(product.currentMarginPct)}</Figure>
        <Figure label="Projected">{formatMargin(product.projectedMarginPct)}</Figure>
        <Figure label="If prices rise">{formatMargin(product.worstCaseMarginPct)}</Figure>
        <Figure label="Selling price">
          {product.suggestedPrice
            ? <span className="inline-flex flex-wrap items-center gap-1">{formatMoney(product.sellingPrice)}<ArrowRight className="size-3.5" aria-label="suggested" /><span className="text-success">{formatRupees(product.suggestedPrice)}</span></span>
            : formatMoney(product.sellingPrice)}
        </Figure>
      </dl>
      <p className="mt-4 text-sm">{product.explanation}</p>
      <p className="mt-2 text-sm"><span className="font-medium">What to do: </span>{product.action}</p>
    </Card>
  );
}

export default function Insights() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    api.get('/insights', { params: { days } })
      .then((response) => { if (isCurrent) { setData(response.data); setError(''); } })
      .catch((cause) => { if (isCurrent) { setData(null); setError(readError(cause).message); } });
    return () => { isCurrent = false; };
  }, [days, attempt]);

  async function askAi() {
    setBusy(true);
    setError('');
    try {
      // Two models may each take 10 seconds before the server gives up.
      setData((await api.post('/insights', null, { params: { days }, timeout: 30_000 })).data);
    } catch (cause) {
      setError(readError(cause).message);
    } finally {
      setBusy(false);
    }
  }

  const isAi = data?.generatedBy === 'ai';
  const canAsk = data && !isAi && data.total > 0 && data.aiStatus !== 'not_configured';

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Insights</h1>
          <p className="mt-1 text-sm text-muted-foreground">What your margins mean and what to do next.</p>
        </div>
        <fieldset disabled={busy}><legend className="sr-only">Look ahead</legend><Choice label="Look ahead" options={HORIZONS} value={days} onChange={setDays} /></fieldset>
      </header>
      {data && <PriceNotice isMock={data.isMock} isStale={data.isStale} />}
      {error && <Card className="mt-6 flex flex-col items-center gap-4 px-6 py-10 text-sm"><p role="alert">{error}</p>{!data && <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>}</Card>}
      {!data && !error && <p className="mt-6 text-sm text-muted-foreground">Loading insights…</p>}
      {data && <>
        <Card className="mt-6 p-5 sm:p-6">
          <p className="text-xs font-medium text-muted-foreground">{isAi ? `Written by Gemini, ${formatMoment(data.generatedAt)}` : 'Standard summary, not AI'}</p>
          <h2 className="mt-2 max-w-3xl text-xl leading-snug font-semibold text-balance">{data.headline}</h2>
          {data.total === 0
            ? <Button asChild className="mt-5"><Link to="/products">Go to products</Link></Button>
            : <div className="mt-5 grid gap-6 lg:grid-cols-2">
              <div><h3 className="text-sm font-semibold">Market outlook</h3><p className="mt-1.5 text-sm">{data.marketOutlook}</p></div>
              {data.nextSteps.length > 0 && <div><h3 className="text-sm font-semibold">Next steps</h3><ol className="mt-1.5 list-decimal space-y-1.5 pl-4 text-sm">{data.nextSteps.map((step) => <li key={step}>{step}</li>)}</ol></div>}
            </div>}
          {canAsk && (
            <div className="mt-6 border-t pt-5">
              {data.aiStatus === 'failed' && <p role="alert" className="mb-3 text-sm text-destructive">Gemini couldn’t give a reliable answer just now. You can try again; the summary above still applies.</p>}
              <Button onClick={askAi} disabled={busy}><Sparkles aria-hidden="true" />{busy ? 'Asking Gemini…' : 'Get AI insights'}</Button>
              <p className="mt-3 max-w-2xl text-xs text-muted-foreground">Sends the names, selling prices, costs and margins of products at risk to Google Gemini. Your name, email and business name are not sent.</p>
            </div>
          )}
          {data.aiStatus === 'not_configured' && data.total > 0 && <p className="mt-6 border-t pt-5 text-xs text-muted-foreground">AI insights are off because no Gemini key is set on the server.</p>}
        </Card>
        {data.products.length > 0 && <section className="mt-8">
          <h2 className="font-semibold">Products at risk in {data.horizonDays} days</h2>
          {data.atRiskCount > data.products.length && <p className="mt-1 text-sm text-muted-foreground">Showing the {data.products.length} most urgent of {data.atRiskCount}. <Link className="underline underline-offset-4" to="/margins">See all margins</Link></p>}
          <div className="mt-4 space-y-4">{data.products.map((product) => <ProductInsight key={product.id} product={product} />)}</div>
        </section>}
        {data.total > 0 && <p className="mt-5 max-w-3xl text-xs text-muted-foreground">All figures are calculated by MarginLens, never by AI. Projections are estimates, not guaranteed prices.</p>}
      </>}
    </>
  );
}
