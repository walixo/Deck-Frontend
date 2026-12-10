import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthShell } from '@/components/auth/AuthShell';
import { ProviderButtons } from '@/components/auth/ProviderButtons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { InlineAlert } from '@/components/ui/States';
import { useAuth } from '@/hooks/useAuth';
import { RequestError } from '@/lib/api';

interface RedirectState {
  from?: string;
  reason?: string;
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as RedirectState;

  /* A failed social sign-in comes back as a redirect, so its message arrives
     in the URL rather than in a caught exception. Read once; the OAuth
     controller is the only thing that sets it. */
  const [params] = useSearchParams();
  const providerError = params.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<RequestError | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login({ email: email.trim(), password });
      navigate(state.from ?? '/', { replace: true });
    } catch (caught) {
      setError(caught instanceof RequestError ? caught : new RequestError('Sign in failed', 0));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle={
        /* `vote` is set by the launch board's vote button, so it is still the
           right thing to say when it is the thing that sent you here. */
        state.reason === 'vote'
          ? 'Sign in to cast your vote — it takes a second.'
          : 'One account for Deck Games, Match and Vault.'
      }
      footer={
        <>
          New to Deck?{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-bold text-accent underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <ProviderButtons action="Sign in" />

      <form onSubmit={submit} className="space-y-4" noValidate>
        {providerError && !error && <InlineAlert>{providerError}</InlineAlert>}
        {error && <InlineAlert>{error.message}</InlineAlert>}

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={error?.fieldError('email')}
          placeholder="you@example.com"
        />

        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={error?.fieldError('password')}
          placeholder="••••••••"
        />

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          Sign in
        </Button>
      </form>

      {/*
       * Development only, and gone from production by the time the bundle is
       * written — `import.meta.env.DEV` is a literal `false` in a build, so
       * this block is dropped rather than hidden. Printing a working email and
       * password on a live sign-in page tells anyone who reads it which
       * accounts exist, and invites them to try the same password against the
       * ones that are not seeded.
       *
       * Kept behind the flag rather than deleted because the seed still makes
       * these accounts, and the next person running the project locally should
       * not have to go looking through seed data for a way in.
       */}
      {import.meta.env.DEV && (
        <div className="mt-6 border border-dashed border-line p-3.5">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em]">
            Trying the demo data?
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Any seeded account works — for example{' '}
            <code className="rounded-full border border-line bg-deep px-1.5 py-0.5 font-mono text-[11px] font-medium text-on-deep">
              ada@deck.dev
            </code>{' '}
            with password{' '}
            <code className="rounded-full border border-line bg-deep px-1.5 py-0.5 font-mono text-[11px] font-medium text-on-deep">
              deck1234
            </code>
            .
          </p>
        </div>
      )}
    </AuthShell>
  );
}
