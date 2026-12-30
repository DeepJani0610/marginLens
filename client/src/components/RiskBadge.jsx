import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

export const RISKS = {
  CRITICAL: { label: 'Critical', icon: CircleAlert, badge: 'bg-red-50 text-red-800', accent: 'text-destructive' },
  WARNING: { label: 'Warning', icon: TriangleAlert, badge: 'bg-amber-50 text-amber-800', accent: 'text-amber-700' },
  HEALTHY: { label: 'Healthy', icon: CircleCheck, badge: 'bg-emerald-50 text-emerald-800', accent: 'text-success' },
};

export function RiskBadge({ status }) {
  const { label, icon: Icon, badge } = RISKS[status];
  return <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', badge)}><Icon className="size-3.5" aria-hidden="true" />{label}</span>;
}
