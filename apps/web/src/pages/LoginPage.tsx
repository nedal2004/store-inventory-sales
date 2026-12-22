import { FormEvent, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ApiError } from '../services/api';
import FormField from '../components/FormField';

const DEMO_ACCOUNTS = [
  { email: 'admin@demo.local', label: 'Admin' },
  { email: 'cashier@demo.local', label: 'Cashier' },
  { email: 'accountant@demo.local', label: 'Accountant' },
];

export default function LoginPage() {
  const { user, login, loading } = useApp();
  const [email, setEmail] = useState('admin@demo.local');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!loading && user) return <Navigate to='/dashboard' replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not log in. Check that the API is running.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='auth-page'>
      <div className='auth-card'>
        <h1>Store Inventory &amp; Sales</h1>
        <p className='muted'>Sign in to manage products, sales and reports.</p>
        {error && (
          <div className='alert alert-error' role='alert'>
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className='stack-tight'>
          <FormField label='Email' htmlFor='login-email' required>
            <input id='login-email' type='email' value={email} onChange={(event) => setEmail(event.target.value)} autoComplete='username' />
          </FormField>
          <FormField label='Password' htmlFor='login-password' required>
            <input id='login-password' type='password' value={password} onChange={(event) => setPassword(event.target.value)} autoComplete='current-password' />
          </FormField>
          <button type='submit' className='btn btn-primary btn-block' disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <div className='auth-demo'>
          <p className='muted'>Demo accounts (password is the demo password set by the seed script):</p>
          <div className='demo-buttons'>
            {DEMO_ACCOUNTS.map((account) => (
              <button key={account.email} type='button' className='btn btn-ghost btn-sm' onClick={() => setEmail(account.email)}>
                {account.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
