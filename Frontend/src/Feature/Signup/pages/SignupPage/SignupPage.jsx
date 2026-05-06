import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../../../../shared/api/api';
import logoProGet from '../../../../assets/Logo.png';

export default function SignupPage({ token, onLogin }) {
  const navigate = useNavigate();
  const [step, setStep] = useState('form');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');

  if (token) {
    return <Navigate to="/" replace />;
  }

  async function sendOtp(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.registerSendOtp({
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
        password: form.password,
      });
      setStep('otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api.registerVerify({ email: form.email, code: otpCode.trim() });
      onLogin(data);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    setError('');
    setLoading(true);
    try {
      await api.registerSendOtp({
        name: form.name,
        email: form.email,
        phone: form.phone || undefined,
        password: form.password,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const otpStep = step === 'otp';

  return (
    <div className="auth-shell">
      <div className="auth-shell-inner">
        <aside className="auth-aside" aria-hidden={false}>
          <img src={logoProGet} alt="" className="auth-aside-logo" width={180} height={45} decoding="async" />
          <h2 className="auth-aside-headline">{otpStep ? 'Check your inbox' : 'Join ProGet'}</h2>
          <p className="auth-aside-copy">
            {otpStep
              ? `We sent a short code to verify ${form.email || 'your email'}. Spam folder? Peek there too.`
              : 'Create your account and enjoy faster checkout, saved addresses, and synced wishlist.'}
          </p>
        </aside>

        <div className="auth-form-column">
          <div className="auth-card auth-card--panel">
            <div className="auth-step-chip" aria-hidden>
              <span className={!otpStep ? 'auth-step-dot active' : 'auth-step-dot done'}>1</span>
              <span className="auth-step-bar" />
              <span className={otpStep ? 'auth-step-dot active' : 'auth-step-dot'}>2</span>
            </div>

            <header className="auth-card-head">
              <p className="auth-eyebrow">{otpStep ? 'Verification' : 'New account'}</p>
              <h1 className="auth-title">{otpStep ? 'Enter your code' : 'Create account'}</h1>
              <p className="auth-subtitle">
                Already registered?{' '}
                <Link className="auth-inline-link" to="/login">
                  Sign in
                </Link>
              </p>
            </header>

            {!otpStep ? (
              <form onSubmit={sendOtp} className="auth-form" noValidate>
                <label className="auth-field-label" htmlFor="signup-name">
                  Full name
                </label>
                <input
                  id="signup-name"
                  className="auth-input"
                  placeholder="Aisha Khan"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  autoComplete="name"
                />

                <label className="auth-field-label" htmlFor="signup-email">
                  Email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  className="auth-input"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  autoComplete="email"
                  autoCapitalize="off"
                />

                <label className="auth-field-label" htmlFor="signup-phone">
                  Phone <span className="auth-optional">(optional)</span>
                </label>
                <input
                  id="signup-phone"
                  className="auth-input"
                  placeholder="+92 300 1234567"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  autoComplete="tel"
                />

                <label className="auth-field-label" htmlFor="signup-password">
                  Password
                </label>
                <input
                  id="signup-password"
                  type="password"
                  className="auth-input"
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                  minLength={6}
                  autoComplete="new-password"
                />

                <p className="auth-hint">We’ll send a one-time code to confirm this email.</p>

                {error ? (
                  <p className="auth-field-error" role="alert">
                    {error}
                  </p>
                ) : null}

                <button className="auth-submit" disabled={loading} type="submit">
                  {loading ? 'Sending…' : 'Continue'}
                </button>
              </form>
            ) : (
              <form onSubmit={verifyOtp} className="auth-form" noValidate>
                <label className="auth-field-label" htmlFor="signup-otp">
                  6-digit code
                </label>
                <input
                  id="signup-otp"
                  className="auth-input auth-input--otp"
                  placeholder="● ● ● ● ● ●"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  required
                  autoFocus
                />

                {error ? (
                  <p className="auth-field-error" role="alert">
                    {error}
                  </p>
                ) : null}

                <button className="auth-submit" disabled={loading || otpCode.length < 4} type="submit">
                  {loading ? 'Verifying…' : 'Verify & finish'}
                </button>

                <div className="auth-secondary-actions">
                  <button
                    type="button"
                    className="auth-secondary-btn"
                    disabled={loading}
                    onClick={resendOtp}
                  >
                    Resend code
                  </button>
                  <button
                    type="button"
                    className="auth-secondary-btn"
                    disabled={loading}
                    onClick={() => {
                      setStep('form');
                      setOtpCode('');
                      setError('');
                    }}
                  >
                    Edit details
                  </button>
                </div>
              </form>
            )}

            <p className="auth-footer-muted">
              <Link className="auth-text-link" to="/">
                ← Back to shop
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
