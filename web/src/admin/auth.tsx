import { forgotSchema, loginSchema, resetSchema, changePasswordSchema, changeEmailSchema } from '@eg/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { api, ApiError } from '../lib/api';
import { SchemaForm } from './form';
import { errorText, Heading, useAction, useToast, useUser } from './ui';

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="grid min-h-screen place-items-center bg-navy-900 p-4">
    <div className="w-full max-w-md rounded-sm bg-white p-8">
      <p className="eyebrow">EG Agri Administration</p>
      <h1 className="mt-1 mb-6 text-2xl md:text-2xl">{title}</h1>
      {children}
    </div>
  </main>
);

export function Login() {
  const client = useQueryClient();
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) return setError('Enter your email and password.');
    setBusy(true);
    setError('');
    try {
      await api('/auth/login', { method: 'POST', body: parsed.data });
      await client.invalidateQueries({ queryKey: ['me'] });
    } catch (err) {
      if (err instanceof ApiError && err.needsCode) setNeedsCode(true);
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="Sign in">
      <form onSubmit={(e) => void submit(e)} className="space-y-4" method="post">
        <label className="block"><span className="label">Email</span><input className="field" name="email" type="email" autoComplete="username" required /></label>
        <label className="block"><span className="label">Password</span><input className="field" name="password" type="password" autoComplete="current-password" required /></label>
        {needsCode && <label className="block"><span className="label">Authentication code</span><input className="field" name="code" inputMode="numeric" autoComplete="one-time-code" autoFocus /></label>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <Link className="link block text-center text-sm" to="/admin/forgot">Forgot your password?</Link>
      </form>
    </Card>
  );
}

export function Forgot() {
  const [sent, setSent] = useState(false);
  return (
    <Card title="Reset your password">
      {sent ? (
        <p role="status">If that address has an account and email is configured, a reset link is on its way.</p>
      ) : (
        <SchemaForm schema={forgotSchema} values={{ email: '' }} submitLabel="Send reset link" fields={[{ type: 'text', name: 'email', label: 'Email', wide: true }]} onSubmit={async (v) => { await api('/auth/forgot', { method: 'POST', body: v }); setSent(true); }} />
      )}
      <Link className="link mt-4 block text-sm" to="/admin">Back to sign in</Link>
    </Card>
  );
}

export function Reset() {
  const token = useLocation().hash.slice(1);
  const toast = useToast();
  const [done, setDone] = useState(false);
  return (
    <Card title="Choose a new password">
      {done ? (
        <p role="status">Your password has been changed.</p>
      ) : (
        <SchemaForm
          schema={resetSchema}
          values={{ token, password: '' }}
          fields={[{ type: 'password', name: 'password', label: 'New password', hint: 'At least 12 characters.', wide: true }]}
          onSubmit={async (v) => {
            try {
              await api('/auth/reset', { method: 'POST', body: v });
              setDone(true);
            } catch (e) {
              toast(errorText(e), true);
              throw e;
            }
          }}
        />
      )}
      <Link className="link mt-4 block text-sm" to="/admin">Go to sign in</Link>
    </Card>
  );
}

export function Account() {
  const user = useUser();
  const client = useQueryClient();
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(null);
  const [code, setCode] = useState('');
  const refresh = () => void client.invalidateQueries({ queryKey: ['me'] });
  const password = useAction((v: unknown) => api('/auth/change-password', { method: 'POST', body: v }), 'Password changed');
  const email = useAction((v: unknown) => api('/auth/change-email', { method: 'POST', body: v }), 'Email changed', refresh);
  const start = useAction(() => api<{ qr: string; secret: string }>('/auth/2fa/setup', { method: 'POST' }), 'Scan the code, then confirm', (r) => setSetup(r as { qr: string; secret: string }));
  const toggle = useAction((action: 'enable' | 'disable') => api(`/auth/2fa/${action}`, { method: 'POST', body: { code } }), 'Two-factor setting saved', () => { setSetup(null); setCode(''); refresh(); });
  const codeInput = <label className="block max-w-48"><span className="label">6-digit code</span><input className="field" inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} /></label>;
  return (
    <>
      <Heading title="My account" />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel">
          <h2 className="mb-4 text-xl md:text-xl">Change email</h2>
          <p className="mb-4 break-all">You sign in as <strong>{user.email}</strong>.</p>
          <SchemaForm schema={changeEmailSchema} values={{ email: '', current: '' }} fields={[{ type: 'text', name: 'email', label: 'New email', wide: true }, { type: 'password', name: 'current', label: 'Current password', wide: true }]} onSubmit={(v) => email.mutateAsync(v)} />
        </section>
        <section className="panel">
          <h2 className="mb-4 text-xl md:text-xl">Change password</h2>
          <SchemaForm schema={changePasswordSchema} values={{ current: '', password: '' }} fields={[{ type: 'password', name: 'current', label: 'Current password', wide: true }, { type: 'password', name: 'password', label: 'New password', wide: true }]} onSubmit={(v) => password.mutateAsync(v)} />
        </section>
        <section className="panel space-y-3">
          <h2 className="text-xl md:text-xl">Two-factor authentication</h2>
          {user.totpEnabled ? (
            <>
              <p>On. Enter a current code to turn it off.</p>
              {codeInput}
              <button className="btn btn-danger btn-sm" onClick={() => toggle.mutate('disable')}>Turn off</button>
            </>
          ) : setup ? (
            <>
              <img src={setup.qr} alt="QR code for your authenticator app" width="180" height="180" />
              <p className="text-sm break-all">Or enter this key: <code>{setup.secret}</code></p>
              {codeInput}
              <button className="btn btn-primary btn-sm" onClick={() => toggle.mutate('enable')}>Confirm and turn on</button>
            </>
          ) : (
            <>
              <p>Off. Protect your account with an authenticator app.</p>
              <button className="btn btn-primary btn-sm" onClick={() => start.mutate()}>Set up</button>
            </>
          )}
        </section>
      </div>
    </>
  );
}
