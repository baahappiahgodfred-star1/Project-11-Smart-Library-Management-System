import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import Alert from '../components/Alert';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    // Checked here as well as on the server: the server is the authority, but
    // there is no reason to make someone wait for a round trip to be told.
    if (form.password.length < 8) return setError('Password must be at least 8 characters.');
    if (form.password !== form.confirm) return setError('The two passwords do not match.');

    setBusy(true);
    try {
      const { name, email, phone, password } = form;
      await register({ name, email, phone, password });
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
        <h1>Join the library</h1>
        <p className="muted">
          Membership is free. You can borrow up to three titles at a time for fourteen days each.
        </p>

        <Alert tone="error" onDismiss={() => setError('')}>
          {error}
        </Alert>

        <form onSubmit={submit} noValidate>
          <div className="field">
            <label htmlFor="name">Full name</label>
            <input id="name" name="name" value={form.name} onChange={update} autoComplete="name" required />
          </div>

          <div className="field">
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" value={form.email} onChange={update} autoComplete="email" required />
          </div>

          <div className="field">
            <label htmlFor="phone">Phone number <span className="muted">(optional)</span></label>
            <input id="phone" name="phone" type="tel" value={form.phone} onChange={update} autoComplete="tel" />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={update}
              autoComplete="new-password"
              minLength={8}
              required
            />
            <small className="muted">At least 8 characters.</small>
          </div>

          <div className="field">
            <label htmlFor="confirm">Confirm password</label>
            <input
              id="confirm"
              name="confirm"
              type="password"
              value={form.confirm}
              onChange={update}
              autoComplete="new-password"
              required
            />
          </div>

          <button type="submit" className="btn btn--block" disabled={busy}>
            {busy ? 'Creating your membership…' : 'Create membership'}
          </button>
        </form>

        <p className="auth__switch">
          Already a member? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
