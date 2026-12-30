import { Gem, LayoutDashboard, LineChart, LogOut, ShieldAlert, Sparkles } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { Brand } from '@/components/Brand';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';

const LINKS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/products', label: 'Products', icon: Gem },
  { to: '/margins', label: 'Margins', icon: ShieldAlert },
  { to: '/market', label: 'Market', icon: LineChart },
  { to: '/insights', label: 'Insights', icon: Sparkles },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen md:flex">
      <aside className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-primary px-4 py-3 text-primary-foreground md:sticky md:top-0 md:h-screen md:w-60 md:flex-col md:flex-nowrap md:items-stretch md:px-4 md:py-6">
        <Brand className="md:px-3" />
        <nav className="order-last flex w-full justify-between gap-0.5 md:justify-start md:gap-1 overflow-x-auto md:order-none md:mt-4 md:flex-1 md:flex-col">
          {LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => cn('flex shrink-0 items-center gap-3 rounded-md px-2 py-2 text-[13px] sm:px-3 sm:text-sm font-medium text-white/75 hover:bg-white/10 hover:text-white', isActive && 'bg-white/10 text-white')}>
              <Icon className="hidden size-4 sm:block" aria-hidden="true" />{label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2 md:block md:border-t md:border-white/15 md:pt-4">
          <div className="hidden px-3 md:block">
            <p className="text-sm font-medium break-words">{user.business.name}</p>
            <p className="truncate text-xs text-white/70">{user.name}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={logout} className="text-white/80 hover:bg-white/10 hover:text-white md:mt-3 md:w-full md:justify-start">
            <LogOut aria-hidden="true" />Log out
          </Button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 md:px-10 md:py-9"><Outlet /></main>
    </div>
  );
}
