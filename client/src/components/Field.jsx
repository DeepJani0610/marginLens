import { useId } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export const selectClass = 'h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export function Field({ label, hint, error, className, options, ...props }) {
  const id = useId();
  const noteId = `${id}-note`;
  const control = { id, 'aria-invalid': Boolean(error), 'aria-describedby': error || hint ? noteId : undefined, ...props };
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {options
        ? <select className={selectClass} {...control}>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select>
        : <Input {...control} />}
      {(error || hint) && <p id={noteId} className={cn('text-xs', error ? 'text-destructive' : 'text-muted-foreground')}>{error || hint}</p>}
    </div>
  );
}
