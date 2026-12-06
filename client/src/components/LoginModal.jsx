import { useEffect } from 'react';
import { useApp } from '../hooks/useApp';
import AuthForm from './AuthForm.jsx';

export default function LoginModal() {
  const { loginModalOpen, loginPrompt, loginMode, setLoginMode, closeLoginModal, authBusy } = useApp();

  useEffect(() => {
    if (!loginModalOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') closeLoginModal(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [loginModalOpen, closeLoginModal]);

  if (!loginModalOpen) return null;

  return (
    <div className="modal-bg" onClick={closeLoginModal} role="dialog" aria-modal="true" aria-label="Authentication">
      <div className="modal auth-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="close" onClick={closeLoginModal} disabled={authBusy} aria-label="Close login modal">✕</button>
        <AuthForm mode={loginMode} onModeChange={setLoginMode} promptText={loginPrompt} />
      </div>
    </div>
  );
}
