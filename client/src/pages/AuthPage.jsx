import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../api/client.js';

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { login, signup } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      // On success the route guard redirects to /chat.
      if (isSignup) await signup(form);
      else await login({ email: form.email, password: form.password });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <main className="auth">
      <form className="auth-card" onSubmit={submit}>
        <h1>{import.meta.env.VITE_APP_NAME}</h1>
        <p className="muted">{isSignup ? 'Create your account' : 'Log in to chat with support'}</p>

        {isSignup && (
          <label>
            Name (optional)
            <input name="name" value={form.name} onChange={update} maxLength={60} autoComplete="name" />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={update} required autoComplete="email" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={update}
            required
            minLength={isSignup ? 8 : undefined}
            maxLength={72}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
          />
          {isSignup && <span className="hint">At least 8 characters</span>}
        </label>

        {error && <div className="error" role="alert">{error}</div>}

        <button className="primary" disabled={busy}>
          {busy ? 'Please wait…' : isSignup ? 'Sign up' : 'Log in'}
        </button>

        <p className="muted">
          {isSignup ? 'Already have an account? ' : 'New here? '}
          <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Log in' : 'Sign up'}</Link>
        </p>
      </form>
    </main>
  );
}
