import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../hooks/useApp';
import { getPasswordStrength } from '../components/AuthForm.jsx';

export default function ResetPassword() {
  const { token } = useParams();
  const nav = useNavigate();
  const { resetPasswordWithToken, authBusy, authError, notify } = useApp();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [localError, setLocalError] = useState('');
  const [doneMsg, setDoneMsg] = useState('');

  const strength = getPasswordStrength(password);
  const err = localError || authError;

  const submit = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (password.length < 6) return setLocalError('New password must be at least 6 characters long.');
    if (password !== confirm) return setLocalError('Passwords do not match.');
    try {
      const res = await resetPasswordWithToken(token, password);
      setDoneMsg(res.message);
      notify('Password updated! You can now sign in.');
      setTimeout(() => nav('/login', { replace: true }), 1800);
    } catch { /* error handled in context */ }
  };

  return (
    <div className="container narrow">
      <div className="card auth-page-card">
        <div className="auth-hero">
          <div className="auth-logo">🍽️ Foodie</div>
          <h2>Set a new password</h2>
          <p className="muted small">Choose a strong password for your Foodie account.</p>
        </div>

        {err && <div className="alert auth-alert">⚠️ {err}</div>}
        {doneMsg && <div className="ok-banner">✅ {doneMsg}</div>}

        {!doneMsg && (
          <form className="form auth-form" onSubmit={submit} noValidate>
            <label className="field-label">New password
              <div className="pw-wrap">
                <input type={showPw ? 'text' : 'password'} placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
                <button type="button" className="pw-toggle" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                  {showPw ? '🙈' : '👁️'}
                </button>
              </div>
            </label>
            {password && (
              <div className="strength-row">
                <div className="gauge" style={{ margin: 0, height: 6, flex: 1 }}>
                  <div className={'gfill ' + strength.tone} style={{ width: `${(strength.score / 4) * 100}%` }} />
                </div>
                <span className={'small tag ' + strength.tone}>{strength.label}</span>
              </div>
            )}
            <label className="field-label">Confirm new password
              <input type={showPw ? 'text' : 'password'} placeholder="Re-enter new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
            </label>
            <button type="submit" className="btn full" disabled={authBusy}>
              {authBusy ? 'Updating password…' : 'Update Password'}
            </button>
          </form>
        )}

        <p className="muted small center" style={{ marginTop: 16 }}>
          <Link to="/login" className="link">← Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
