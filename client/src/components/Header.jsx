import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../hooks/useApp';

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Lucknow'];

export default function Header() {
  const { user, authLoading, logout, openLoginModal, cart, wishlist, city, setCity, track } = useApp();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const nav = useNavigate();
  const count = cart.reduce((s, i) => s + i.qty, 0);

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    track('search', { query: q.trim() });
    nav(`/restaurants?search=${encodeURIComponent(q.trim())}`); setQ('');
  };

  return (
    <header className="header">
      <div className="container header-in">
        <Link to="/" className="logo">🍽️ Foodie</Link>
        <select className="city" value={city} onChange={(e) => setCity(e.target.value)} aria-label="Select location">
          {CITIES.map((c) => <option key={c} value={c}>📍 {c}</option>)}
        </select>
        <form className="hsearch" onSubmit={submit}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search restaurants, cuisines or dishes" />
          <button>🔍</button>
        </form>
        <button className="burger" onClick={() => setOpen(!open)} aria-label="Toggle navigation">☰</button>
        <nav className={open ? 'nav open' : 'nav'} onClick={() => setOpen(false)}>
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/restaurants">Restaurants</NavLink>
          <NavLink to="/ai-dashboard">AI Insights</NavLink>
          <NavLink to="/blog">Blog</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/contact">Contact</NavLink>
          <NavLink to="/restaurants?wishlist=1" className="pill" title="Wishlist">❤️ {wishlist.length}</NavLink>
          <NavLink to="/checkout" className="pill cart">🛒 {count}</NavLink>
          {!authLoading && (
            user ? (
              <div className="profile-menu" ref={menuRef} onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="profile-trigger"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-expanded={menuOpen}
                >
                  {user.picture ? (
                    <img src={user.picture} alt={user.name} className="avatar" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="avatar avatar-fallback">{user.name?.[0]?.toUpperCase() || 'U'}</span>
                  )}
                  <span className="user-name">{user.name}</span>
                  <span className="chev">▾</span>
                </button>
                {menuOpen && (
                  <div className="dropdown">
                    <div className="dropdown-head">
                      <b>{user.name}</b>
                      <small className="muted">{user.email}</small>
                    </div>
                    <Link to="/profile" onClick={() => { setMenuOpen(false); setOpen(false); }}>👤 My Profile</Link>
                    <Link to="/orders" onClick={() => { setMenuOpen(false); setOpen(false); }}>📦 My Orders</Link>
                    {user.role === 'admin' && (
                      <Link to="/admin" onClick={() => { setMenuOpen(false); setOpen(false); }}>🛡️ Admin Panel</Link>
                    )}
                    <Link to="/restaurants?wishlist=1" onClick={() => { setMenuOpen(false); setOpen(false); }}>❤️ Wishlist ({wishlist.length})</Link>
                    <hr />
                    <button
                      type="button"
                      className="dropdown-logout"
                      onClick={() => { setMenuOpen(false); setOpen(false); logout(); }}
                    >
                      🚪 Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                className="btn sm"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpen(false);
                  openLoginModal();
                }}
              >
                Sign in
              </button>
            )
          )}
        </nav>
      </div>
    </header>
  );
}
