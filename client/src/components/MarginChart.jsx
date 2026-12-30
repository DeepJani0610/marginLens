import { Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMargin } from '@/lib/format';

const axisText = { fill: 'var(--muted-foreground)', fontSize: 12 };
const shorten = (name) => (name.length > 19 ? `${name.slice(0, 18).trimEnd()}…` : name);

function ProductTick({ x, y, payload, items }) {
  const item = items.get(payload.value);
  return (
    <text x={x} y={y} textAnchor="end" fontSize="12">
      <tspan x={x} dy="-3" fill="var(--muted-foreground)">{shorten(item.name)}</tspan>
      <tspan x={x} dy="15" fill="var(--foreground)" fontWeight="600">{formatMargin(item.projected)}</tspan>
    </text>
  );
}

function MinimumMark({ cx, cy }) {
  return cx === undefined ? null : <line x1={cx} x2={cx} y1={cy - 12} y2={cy + 12} stroke="var(--foreground)" strokeWidth="2" />;
}

function MarginTooltip({ active, payload }) {
  const item = payload?.[0]?.payload;
  if (!active || !item) return null;
  return (
    <div className="max-w-60 rounded-md border bg-card px-3 py-2 text-xs shadow-md">
      <p className="font-medium">{item.name}</p>
      <p className="mt-1 tabular-nums">Projected {formatMargin(item.projected)}</p>
      <p className="tabular-nums text-muted-foreground">Now {formatMargin(item.current)}, minimum {formatMargin(item.minimum)}</p>
    </div>
  );
}

export function MarginChart({ items }) {
  const data = items.map(({ product, current, projected }) => ({
    id: product.id,
    name: product.name,
    projected: Number(projected.marginPct),
    current: Number(current.marginPct),
    minimum: Number(product.minMarginPct),
  }));
  const byId = new Map(data.map((item) => [item.id, item]));
  return (
    <>
      <div style={{ height: data.length * 42 + 32 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart layout="vertical" data={data} margin={{ top: 0, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid horizontal={false} stroke="var(--border)" />
            <XAxis type="number" tickFormatter={(value) => `${value}%`} tick={axisText} tickLine={false} axisLine={false} />
            <YAxis type="category" dataKey="id" interval={0} tick={<ProductTick items={byId} />} tickLine={false} axisLine={false} width={136} />
            <Tooltip isAnimationActive={false} content={<MarginTooltip />} cursor={{ fill: 'var(--muted)', opacity: 0.6 }} />
            <ReferenceLine x={0} stroke="var(--input)" />
            <Bar dataKey="projected" fill="var(--chart)" barSize={14} radius={[0, 4, 4, 0]} isAnimationActive={false} />
            <Line dataKey="minimum" stroke="none" dot={<MinimumMark />} activeDot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-3 flex gap-5 text-xs text-muted-foreground">
        <li className="flex items-center gap-2"><span className="h-2.5 w-4 rounded-r-sm bg-[var(--chart)]" aria-hidden="true" />Projected margin</li>
        <li className="flex items-center gap-2"><span className="h-3.5 w-0.5 bg-foreground" aria-hidden="true" />Your minimum</li>
      </ul>
    </>
  );
}
