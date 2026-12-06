import { useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { useApp } from '../../hooks/useApp';
import { api } from '../../services/api';

const EMAIL_RX = /^\S+@\S+\.\S+$/;

export default function AdminLogin() {
  const { user, authLoading, loginWithEmail, logout, notify } = useApp();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!authLoading && user?.role === 'admin') return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!EMAIL_RX.test(email.trim())) return setError('Please enter a valid email address.');
    if (!password) return setError('Please enter your password.');
    setBusy(true);
    try {
      const data = await loginWithEmail({ email: email.trim(), password, rememberMe: true });
      if (data.user?.role === 'admin') {
        notify('Welcome back, admin!');
        nav('/admin', { replace: true });
      } else {
        await logout();
        setError('This account does not have admin access.');
      }
    } catch {
      /* authError already shown via context; mirror it locally */
      setError('Invalid email or password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container narrow">
      <div className="card auth-page-card">
        <div className="auth-box-wrap">
          <div className="auth-hero">
            <div className="auth-logo">🛡️ Foodie Admin</div>
            <h2>Admin sign in</h2>
            <p className="muted small" style={{ margin: 0 }}>Restricted area — authorized personnel only.</p>
          </div>
          {error && <div className="alert auth-alert">⚠️ {error}</div>}
          <form className="form auth-form" onSubmit={submit} noValidate>
            <label className="field-label">Email address
              <input type="email" placeholder="admin@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </label>
            <label className="field-label">Password
              <input type="password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </label>
            <button type="submit" className="btn full" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
          <p className="muted small center" style={{ marginTop: 16, marginBottom: 0 }}>
            <Link to="/" className="link-btn">← Back to Foodie</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
