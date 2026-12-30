import { useEffect, useState } from 'react';
import { api } from '@/api/client';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const TONES = { good: 'text-success', bad: 'text-destructive', wait: 'text-muted-foreground' };

function describe(health) {
  if (!health) return { api: ['Checking', 'wait'], database: ['Checking', 'wait'] };
  if (health === 'unreachable') return { api: ['Unreachable', 'bad'], database: ['Unknown', 'wait'] };
  return {
    api: ['Running', 'good'],
    database: health.database === 'connected' ? ['Connected', 'good'] : ['Unavailable', 'bad'],
  };
}

function StatusRow({ label, state: [text, tone] }) {
  return (
    <div className="flex items-center justify-between px-6 py-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn('text-sm font-medium', TONES[tone])}>{text}</dd>
    </div>
  );
}

export default function SystemStatus() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api.get('/health')
      .then(({ data }) => setHealth(data))
      .catch(({ response }) => setHealth(response?.data?.database ? response.data : 'unreachable'));
  }, []);

  const state = describe(health);
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Margin<span className="text-gold">Lens</span></h1>
      <p className="mt-2 text-muted-foreground">Setup check</p>
      <Card className="mt-6">
        <dl className="divide-y" aria-live="polite">
          <StatusRow label="API" state={state.api} />
          <StatusRow label="Database" state={state.database} />
        </dl>
      </Card>
    </main>
  );
}
