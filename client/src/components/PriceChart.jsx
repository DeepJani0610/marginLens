import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDay, formatFullDate, formatMoney, formatRupees } from '@/lib/format';

const COLORS = { GOLD: 'var(--gold)', SILVER: 'var(--silver)' };
const DAY = 86_400_000;
const axisText = { fill: 'var(--muted-foreground)', fontSize: 12 };

function PriceTooltip({ active, payload }) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="rounded-md border bg-card px-3 py-2 text-xs shadow-md">
      <p className="text-muted-foreground">{formatFullDate(point.time)}</p>
      <p className="mt-1 text-sm font-semibold tabular-nums">{formatMoney(point.price ?? point.estimate)} / g{point.price === undefined && ' estimated'}</p>
      <p className="mt-0.5 text-muted-foreground tabular-nums">
        {point.price === undefined ? `Range ${formatMoney(point.range[0])} to ${formatMoney(point.range[1])}` : `${formatMoney(point.international)} before duty`}
      </p>
    </div>
  );
}

function LegendItem({ children, label }) {
  return <li className="flex items-center gap-2"><svg width="20" height="10" aria-hidden="true">{children}</svg>{label}</li>;
}

export function PriceChart({ metal, points, horizons }) {
  const color = COLORS[metal];
  const data = points.map(({ date, domestic, international }) => ({ time: Date.parse(date), price: Number(domestic), international }));
  if (horizons) {
    // The estimate starts where the real prices end, so the two lines join.
    const last = data.at(-1);
    data[data.length - 1] = { ...last, estimate: last.price, range: [last.price, last.price] };
    data.push(...horizons.map((h) => ({
      time: last.time + h.horizonDays * DAY, estimate: Number(h.estimate), range: [Number(h.low), Number(h.high)],
    })));
  }
  return (
    <>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="time" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={formatDay} tick={axisText} tickLine={false} axisLine={{ stroke: 'var(--border)' }} minTickGap={48} tickMargin={8} />
            <YAxis domain={['auto', 'auto']} tickFormatter={formatRupees} tick={axisText} tickLine={false} axisLine={false} width={64} />
            <Tooltip isAnimationActive={false} content={<PriceTooltip />} cursor={{ stroke: 'var(--muted-foreground)', strokeWidth: 1 }} />
            <Area dataKey="range" type="linear" stroke="none" fill={color} fillOpacity={0.18} activeDot={false} isAnimationActive={false} />
            <Line dataKey="price" type="linear" stroke={color} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: 'var(--card)', strokeWidth: 2 }} isAnimationActive={false} />
            <Line dataKey="estimate" type="linear" stroke={color} strokeWidth={2} strokeDasharray="5 4" dot={false} activeDot={{ r: 5, stroke: 'var(--card)', strokeWidth: 2 }} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {horizons && (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <LegendItem label="Actual price"><line x1="0" x2="20" y1="5" y2="5" stroke={color} strokeWidth="2" /></LegendItem>
          <LegendItem label="Estimate"><line x1="0" x2="20" y1="5" y2="5" stroke={color} strokeWidth="2" strokeDasharray="5 4" /></LegendItem>
          <LegendItem label="Likely range"><rect width="20" height="10" rx="2" fill={color} fillOpacity="0.18" /></LegendItem>
        </ul>
      )}
    </>
  );
}
