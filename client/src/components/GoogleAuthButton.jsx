import { GoogleLogin } from '@react-oauth/google';
import { useApp } from '../hooks/useApp';

export default function GoogleAuthButton({ compact = false, width }) {
  const { loginWithGoogle, authBusy, setAuthError, notify } = useApp();
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  if (!clientId || clientId.includes('your-google-client-id')) {
    return (
      <button
        type="button"
        className="btn ghost sm"
        onClick={() => notify('Set VITE_GOOGLE_CLIENT_ID in client/.env to enable Google Login')}
      >
        Continue with Google
      </button>
    );
  }

  return (
    <div className={'google-btn-wrap' + (authBusy ? ' is-busy' : '')} onClick={(e) => e.stopPropagation()}>
      <GoogleLogin
        text="continue_with"
        shape="pill"
        theme="outline"
        size={compact ? 'medium' : 'large'}
        width={width}
        onSuccess={async (res) => {
          try {
            if (!res.credential) throw new Error('No Google credential received');
            await loginWithGoogle(res.credential);
          } catch (err) {
            notify(err.message || 'Google login failed');
          }
        }}
        onError={() => {
          const msg = 'Google sign-in was cancelled or failed. Please try again.';
          setAuthError(msg);
          notify(msg);
        }}
      />
    </div>
  );
}
