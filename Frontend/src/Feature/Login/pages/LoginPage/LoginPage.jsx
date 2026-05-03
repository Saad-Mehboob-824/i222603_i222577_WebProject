import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../../../../shared/api/api';
import logoProGet from '../../../../assets/Logo.png';

export default function LoginPage({ token, onLogin }) {
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from?.pathname || '/';
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  if (token) {
    return <Navigate to="/" replace />;
  }

  async function loginSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api.login({ email: form.email, password: form.password });
      onLogin(data);
      navigate(from === '/login' ? '/' : from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-shell-inner">
        <aside className="auth-aside" aria-hidden={false}>
          <img src={logoProGet} alt="" className="auth-aside-logo" width={180} height={45} decoding="async" />
          <h2 className="auth-aside-headline">Fresh groceries, delivered fast</h2>
          <p className="auth-aside-copy">
            One account for your cart, wishlist, and order history — pick up where you left off on any device.
          </p>
          <ul className="auth-aside-points">
            <li>Synced cart &amp; saved addresses</li>
            <li>Order tracking in one place</li>
          </ul>
        </aside>

        <div className="auth-form-column">
          <div className="auth-card auth-card--panel">
            <header className="auth-card-head">
              <p className="auth-eyebrow">Account</p>
              <h1 className="auth-title">Welcome back</h1>
              <p className="auth-subtitle">
                Sign in with your email — new to ProGet?{' '}
                <Link className="auth-inline-link" to="/signup">
                  Create an account
                </Link>
              </p>
            </header>

            <form onSubmit={loginSubmit} className="auth-form" noValidate>
              <label className="auth-field-label" htmlFor="login-email">
                Email
              </label>
              <input
                id="login-email"
                name="email"
                className="auth-input"
                placeholder="you@example.com"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
                autoComplete="email"
                autoCapitalize="off"
              />

              <label className="auth-field-label" htmlFor="login-password">
                Password
              </label>
              <input
                id="login-password"
                name="password"
                className="auth-input"
                placeholder="Enter your password"
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                autoComplete="current-password"
              />

              {error ? (
                <p className="auth-field-error" role="alert">
                  {error}
                </p>
              ) : null}

              <button className="auth-submit" disabled={loading} type="submit">
                {loading ? 'Signing you in…' : 'Sign in'}
              </button>
            </form>

            <p className="auth-footer-muted">
              <Link className="auth-text-link" to={from !== '/login' ? from : '/'}>
                ← Back to shop
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
