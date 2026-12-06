import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../hooks/useApp';
import AuthForm from '../components/AuthForm.jsx';

export default function Login({ initialMode = 'login' }) {
  const { user, authLoading } = useApp();
  const [mode, setMode] = useState(initialMode);
  const nav = useNavigate();

  useEffect(() => { setMode(initialMode); }, [initialMode]);
  useEffect(() => {
    if (!authLoading && user) nav('/', { replace: true });
  }, [user, authLoading, nav]);

  return (
    <div className="container narrow">
      <div className="card auth-page-card">
        <AuthForm mode={mode} onModeChange={setMode} />
      </div>
    </div>
  );
}
