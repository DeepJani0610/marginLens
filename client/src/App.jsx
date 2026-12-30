import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import AppLayout from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import AuthPage from '@/pages/AuthPage';
import Dashboard from '@/pages/Dashboard';
import Insights from '@/pages/Insights';
import MarginAnalysis from '@/pages/MarginAnalysis';
import Market from '@/pages/Market';
import Products from '@/pages/Products';
import SystemStatus from '@/pages/SystemStatus';

function SessionGate() {
  const { status, error, retry } = useAuth();
  if (status === 'ready') return <Outlet />;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center text-sm text-muted-foreground">
      {status === 'loading' ? <p>Loading…</p> : <><p role="alert">{error}</p><Button variant="outline" onClick={retry}>Try again</Button></>}
    </main>
  );
}

function RequireLogin() {
  const { user } = useAuth();
  return user ? <AppLayout /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/status" element={<SystemStatus />} />
          <Route element={<SessionGate />}>
            <Route path="/login" element={<AuthPage key="login" mode="login" />} />
            <Route path="/register" element={<AuthPage key="register" mode="register" />} />
            <Route element={<RequireLogin />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/margins" element={<MarginAnalysis />} />
              <Route path="/insights" element={<Insights />} />
              <Route path="/market" element={<Market />} />
              <Route path="/products" element={<Products />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
