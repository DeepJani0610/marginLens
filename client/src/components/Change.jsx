import { ArrowDown, ArrowUp, Minus } from 'lucide-react';

// Shown without good or bad colours: a rise helps stock you hold and hurts stock you must replace.
export function Change({ value }) {
  if (value === null) return <span className="text-muted-foreground">No data</span>;
  const amount = Number(value);
  const Icon = amount > 0 ? ArrowUp : amount < 0 ? ArrowDown : Minus;
  return (
    <span className="inline-flex items-center gap-1 font-medium tabular-nums">
      <Icon className="size-3.5" aria-hidden="true" />
      <span className="sr-only">{amount > 0 ? 'Up' : amount < 0 ? 'Down' : 'No change'}</span>
      {Math.abs(amount).toFixed(2)}%
    </span>
  );
}
