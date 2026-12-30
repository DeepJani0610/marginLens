import { cn } from '@/lib/utils';

export function Brand({ className }) {
  return <span className={cn('text-xl font-semibold tracking-tight', className)}>Margin<span className="text-gold">Lens</span></span>;
}
