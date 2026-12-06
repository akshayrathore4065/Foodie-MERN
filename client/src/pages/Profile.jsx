import { Link } from 'react-router-dom';
import { useApp } from '../hooks/useApp';
import GoogleAuthButton from '../components/GoogleAuthButton.jsx';

export default function Profile() {
  const { user, authLoading, wishlist, cart, logout, openLoginModal } = useApp();

  if (authLoading) return <div className="container empty">Loading profile…</div>;

  if (!user) {
    return (
      <div className="container narrow">
        <div className="card pad center auth-gate">
          <div className="emoji-xl">👤</div>
          <h2>Sign in to view your profile</h2>
          <p className="muted">Access your account details, saved favourites, and order history.</p>
          <div className="auth-action row gap wrap">
            <button type="button" className="btn" onClick={() => openLoginModal('Sign in to view your profile.')}>Sign in / Create account</button>
            <GoogleAuthButton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container narrow">
      <h1>My Profile</h1>
      <div className="card profile-card">
        {user.picture ? (
          <img src={user.picture} alt={user.name} className="profile-avatar" referrerPolicy="no-referrer" />
        ) : (
          <div className="profile-avatar avatar-fallback">{user.name?.[0]?.toUpperCase() || 'U'}</div>
        )}
        <div className="grow">
          <h2 style={{ margin: 0 }}>{user.name}</h2>
          <p className="muted" style={{ margin: '4px 0 10px' }}>{user.email}</p>
          <div className="row meta wrap">
            <span>✅ Verified Google Account</span>
            {user.createdAt && <span>📅 Joined {new Date(user.createdAt).toLocaleDateString()}</span>}
            {user.lastLoginAt && <span>🕒 Last login {new Date(user.lastLoginAt).toLocaleString()}</span>}
          </div>
        </div>
        <button type="button" className="btn ghost sm" onClick={logout}>Logout</button>
      </div>

      <div className="grid three" style={{ marginTop: 16 }}>
        <Link to="/orders" className="card pad center">
          <div className="emoji-lg">📦</div>
          <h3>My Orders</h3>
          <p className="muted small">View past & active orders</p>
        </Link>
        <Link to="/restaurants?wishlist=1" className="card pad center">
          <div className="emoji-lg">❤️</div>
          <h3>Wishlist ({wishlist.length})</h3>
          <p className="muted small">Your saved restaurants & dishes</p>
        </Link>
        <Link to="/checkout" className="card pad center">
          <div className="emoji-lg">🛒</div>
          <h3>Cart ({cart.reduce((s, i) => s + i.qty, 0)})</h3>
          <p className="muted small">Go to checkout</p>
        </Link>
      </div>
    </div>
  );
}
