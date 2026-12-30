import { cn } from '@/lib/utils';

export function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-md bg-muted p-1">
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}
          className={cn('rounded px-3 py-1 text-sm whitespace-nowrap text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring', value === key && 'bg-card font-medium text-foreground shadow-xs')}>{text}</button>
      ))}
    </div>
  );
}
