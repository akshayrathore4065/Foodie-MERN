import { Link, NavLink, Outlet, Navigate, useNavigate } from 'react-router-dom';
import { useApp } from '../../hooks/useApp';

const LINKS = [
  { to: '/admin', label: '📊 Dashboard', end: true },
  { to: '/admin/restaurants', label: '🍽️ Restaurants' },
  { to: '/admin/menu', label: '🍔 Food / Menu' },
  { to: '/admin/orders', label: '🧾 Orders' },
  { to: '/admin/users', label: '👥 Users' },
];

export function RequireAdmin({ children }) {
  const { user, authLoading } = useApp();
  if (authLoading) return <div className="container empty">Loading…</div>;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== 'admin') {
    return (
      <div className="container narrow">
        <div className="card pad center" style={{ marginTop: 40 }}>
          <div className="emoji-xl">🔒</div>
          <h2>Admin access required</h2>
          <p className="muted">You are signed in as {user.email}, but this area is restricted to administrators.</p>
        </div>
      </div>
    );
  }
  return children;
}

export default function AdminLayout() {
  const { user, logout, notify } = useApp();
  const nav = useNavigate();

  const doLogout = async () => {
    await logout();
    notify('Logged out');
    nav('/', { replace: true });
  };

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <Link to="/" className="admin-logo">🍽️ Foodie <span>Admin</span></Link>
        <nav className="admin-nav">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => 'admin-link' + (isActive ? ' on' : '')}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-side-foot">
          <Link to="/" className="admin-link">🌐 Back to Website</Link>
          <div className="admin-user">
            <b>{user?.name}</b>
            <small className="muted">{user?.email}</small>
          </div>
          <button type="button" className="admin-link btn-ghost" onClick={doLogout}>🚪 Logout</button>
        </div>
      </aside>
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
