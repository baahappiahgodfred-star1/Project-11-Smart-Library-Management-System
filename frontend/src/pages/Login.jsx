import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import Alert from '../components/Alert';
import { useAuth } from '../context/AuthContext';

const DEMO = [
  { label: 'Admin', email: 'librarian@smartlibrary.gh', password: 'Library2026!' },
  { label: 'Librarian', email: 'akosua@smartlibrary.gh', password: 'Library2026!' },
  { label: 'Member', email: 'kwame@example.com', password: 'Member2026!' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(params.get('expired') ? 'Your session expired, please sign in again.' : '');
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="card auth__card">
        <h1>Sign in</h1>
        <p className="muted">Access your loans, or the librarian desk if you are staff.</p>

        <Alert tone="error" onDismiss={() => setError('')}>
          {error}
        </Alert>

        <form onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={update}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={update}
              required
            />
          </div>

          <button type="submit" className="btn btn--block" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="auth__switch">
          No account yet? <Link to="/register">Join the library</Link>
        </p>

        {/*
          Demo credentials are printed here because this is a coursework project
          that is meant to be opened and understood in under a minute. A real
          deployment would obviously not ship this block.
        */}
        <div className="auth__demo">
          <h2>Demo accounts</h2>
          <ul>
            {DEMO.map((d) => (
              <li key={d.email}>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setForm({ email: d.email, password: d.password })}
                >
                  Use {d.label}
                </button>
                <code>{d.email}</code>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
