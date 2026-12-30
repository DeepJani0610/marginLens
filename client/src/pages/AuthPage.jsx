import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { readError } from '@/api/client';
import { Brand } from '@/components/Brand';
import { Field } from '@/components/Field';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';

const COPY = {
  login: { title: 'Log in', intro: 'See how today’s metal prices affect your margins.', submit: 'Log in', busy: 'Logging in…', prompt: 'New to MarginLens?', link: 'Create an account', to: '/register' },
  register: { title: 'Create your account', intro: 'Set up your business to start tracking margins.', submit: 'Create account', busy: 'Creating account…', prompt: 'Already have an account?', link: 'Log in', to: '/login' },
};

export default function AuthPage({ mode }) {
  const auth = useAuth();
  const copy = COPY[mode];
  const [form, setForm] = useState({ businessName: '', name: '', email: '', password: '' });
  const [problem, setProblem] = useState({ message: '', fields: {} });
  const [busy, setBusy] = useState(false);

  if (auth.user) return <Navigate to="/dashboard" replace />;

  const bind = (name) => ({
    name, value: form[name], error: problem.fields[name], required: true,
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setProblem({ message: '', fields: {} });
    try {
      await auth[mode](mode === 'login' ? { email: form.email, password: form.password } : form);
    } catch (error) {
      setProblem(readError(error));
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <Brand className="text-2xl" />
      <Card className="mt-6 p-6 sm:p-8">
        <h1 className="text-xl font-semibold">{copy.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{copy.intro}</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === 'register' && <>
            <Field label="Business name" autoComplete="organization" {...bind('businessName')} />
            <Field label="Your name" autoComplete="name" {...bind('name')} />
          </>}
          <Field label="Email" type="email" autoComplete="email" {...bind('email')} />
          <Field label="Password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} hint={mode === 'register' ? 'At least 8 characters' : undefined} {...bind('password')} />
          {problem.message && <p role="alert" className="text-sm text-destructive">{problem.message}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? copy.busy : copy.submit}</Button>
        </form>
      </Card>
      <p className="mt-5 text-center text-sm text-muted-foreground">{copy.prompt} <Link to={copy.to} className="font-medium text-foreground underline underline-offset-4">{copy.link}</Link></p>
    </main>
  );
}
