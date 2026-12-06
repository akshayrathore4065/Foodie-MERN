import { useState } from 'react';
import { useApp } from '../hooks/useApp';
import GoogleAuthButton from './GoogleAuthButton.jsx';

const EMAIL_RX = /^\S+@\S+\.\S+$/;

export function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', tone: '' };
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  const levels = [
    { label: 'Weak', tone: 'low' },
    { label: 'Weak', tone: 'low' },
    { label: 'Fair', tone: 'mid' },
    { label: 'Good', tone: 'high' },
    { label: 'Strong', tone: 'vhigh' },
  ];
  return { score: Math.max(1, score), ...levels[score] };
}

export default function AuthForm({ mode, onModeChange, promptText, onDone }) {
  const { loginWithEmail, registerWithEmail, requestPasswordReset, authBusy, authError, setAuthError, notify } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [localError, setLocalError] = useState('');
  const [resetSentMsg, setResetSentMsg] = useState('');

  const switchMode = (next) => {
    setLocalError('');
    setAuthError('');
    setResetSentMsg('');
    onModeChange(next);
  };

  const strength = getPasswordStrength(password);
  const errorToShow = localError || authError;

  const handleLogin = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (!EMAIL_RX.test(email.trim())) return setLocalError('Please enter a valid email address.');
    if (!password) return setLocalError('Please enter your password.');
    try {
      await loginWithEmail({ email: email.trim(), password, rememberMe });
      if (onDone) onDone();
    } catch { /* error handled in context */ }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLocalError('');
    if (name.trim().length < 2) return setLocalError('Please enter your full name (at least 2 characters).');
    if (!EMAIL_RX.test(email.trim())) return setLocalError('Please enter a valid email address.');
    if (password.length < 6) return setLocalError('Password must be at least 6 characters long.');
    if (password !== confirm) return setLocalError('Passwords do not match.');
    if (!agreeTerms) return setLocalError('Please agree to the Terms and Conditions to continue.');
    try {
      await registerWithEmail({ name: name.trim(), email: email.trim(), password });
      if (onDone) onDone();
    } catch { /* error handled in context */ }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setLocalError('');
    setResetSentMsg('');
    if (!EMAIL_RX.test(email.trim())) return setLocalError('Please enter your registered email address.');
    try {
      const res = await requestPasswordReset(email.trim());
      setResetSentMsg(res.message);
      notify('Reset instructions sent if account exists');
    } catch { /* error handled in context */ }
  };

  return (
    <div className="auth-box-wrap">
      <div className="auth-hero">
        <div className="auth-logo">🍽️ Foodie</div>
        <h2>
          {mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Forgot password?' : 'Welcome back'}
        </h2>
        <p className="muted small" style={{ margin: 0 }}>
          {promptText || (mode === 'signup'
            ? 'Join Foodie to order from top local kitchens and track deliveries live.'
            : mode === 'forgot'
              ? 'Enter your email address and we will send you a secure reset link.'
              : 'Sign in with your email or Google account to continue.')}
        </p>
      </div>

      {errorToShow && <div className="alert auth-alert">⚠️ {errorToShow}</div>}
      {resetSentMsg && <div className="ok-banner">✅ {resetSentMsg}</div>}

      {mode === 'login' && (
        <form className="form auth-form" onSubmit={handleLogin} noValidate>
          <label className="field-label">Email address
            <input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <label className="field-label">Password
            <div className="pw-wrap">
              <input type={showPw ? 'text' : 'password'} placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
              <button type="button" className="pw-toggle" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                {showPw ? '🙈' : '👁️'}
              </button>
            </div>
          </label>
          <div className="row between wrap gap" style={{ fontSize: '.85rem' }}>
            <label className="check"><input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} /> Remember me</label>
            <button type="button" className="link-btn" onClick={() => switchMode('forgot')}>Forgot password?</button>
          </div>
          <button type="submit" className="btn full" disabled={authBusy}>
            {authBusy ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      )}

      {mode === 'signup' && (
        <form className="form auth-form" onSubmit={handleSignup} noValidate>
          <label className="field-label">Full Name
            <input type="text" placeholder="Priya Sharma" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          <label className="field-label">Email Address
            <input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <label className="field-label">Create Password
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
          <label className="field-label">Confirm Password
            <div className="pw-wrap">
              <input type={showConfirm ? 'text' : 'password'} placeholder="Re-enter password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
              <button type="button" className="pw-toggle" onClick={() => setShowConfirm((v) => !v)} aria-label={showConfirm ? 'Hide password' : 'Show password'}>
                {showConfirm ? '🙈' : '👁️'}
              </button>
            </div>
          </label>
          <label className="check small" style={{ textAlign: 'left' }}>
            <input type="checkbox" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)} />
            <span>I agree to Foodie&apos;s Terms and Conditions</span>
          </label>
          <button type="submit" className="btn full" disabled={authBusy}>
            {authBusy ? 'Creating account…' : 'Create Account'}
          </button>
        </form>
      )}

      {mode === 'forgot' && (
        <form className="form auth-form" onSubmit={handleForgot} noValidate>
          <label className="field-label">Registered email address
            <input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <button type="submit" className="btn full" disabled={authBusy}>
            {authBusy ? 'Sending reset link…' : 'Send Reset Link'}
          </button>
        </form>
      )}

      {mode !== 'forgot' && (
        <>
          <div className="auth-divider"><span>or</span></div>
          <div className="auth-action">
            {authBusy ? (
              <div className="auth-loading"><span className="spinner" /><span>Please wait…</span></div>
            ) : (
              <GoogleAuthButton width="300" />
            )}
          </div>
        </>
      )}

      <p className="muted small center" style={{ marginTop: 16, marginBottom: 0 }}>
        {mode === 'login' && (
          <>New to Foodie? <button type="button" className="link-btn" onClick={() => switchMode('signup')}>Create Account</button></>
        )}
        {mode === 'signup' && (
          <>Already have an account? <button type="button" className="link-btn" onClick={() => switchMode('login')}>Sign In</button></>
        )}
        {mode === 'forgot' && (
          <>Remembered your password? <button type="button" className="link-btn" onClick={() => switchMode('login')}>Back to Sign In</button></>
        )}
      </p>
    </div>
  );
}
