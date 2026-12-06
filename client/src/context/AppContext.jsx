import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { api } from '../services/api';
import { loadFromStorage } from '../utils/storage';

const Ctx = createContext();
export const useApp = () => useContext(Ctx);
const load = loadFromStorage;

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginPrompt, setLoginPrompt] = useState('');
  const [loginMode, setLoginMode] = useState('login');
  const pendingActionRef = useRef(null);

  const [cart, setCart] = useState(() => load('fd_cart', []));
  const [wishlist, setWishlist] = useState(() => load('fd_wish', []));
  const [city, setCity] = useState(() => localStorage.getItem('fd_city') || 'Bengaluru');
  const [events, setEvents] = useState(() => load('fd_events', []));
  const [toast, setToast] = useState('');
  const timer = useRef();
  const sessionId = useRef(localStorage.getItem('fd_sid') || (() => {
    const s = 's_' + Math.random().toString(36).slice(2, 10);
    localStorage.setItem('fd_sid', s); return s;
  })()).current;

  useEffect(() => {
    api('/auth/me')
      .then((d) => setUser(d.user || null))
      .catch(() => setUser(null))
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => localStorage.setItem('fd_cart', JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem('fd_wish', JSON.stringify(wishlist)), [wishlist]);
  useEffect(() => localStorage.setItem('fd_city', city), [city]);
  useEffect(() => localStorage.setItem('fd_events', JSON.stringify(events)), [events]);

  const notify = useCallback((msg) => {
    setToast(msg); clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(''), 3000);
  }, []);

  const openLoginModal = useCallback((prompt = '', onAfterLogin = null, mode = 'login') => {
    setAuthError('');
    setLoginPrompt(prompt);
    setLoginMode(mode);
    pendingActionRef.current = typeof onAfterLogin === 'function' ? onAfterLogin : null;
    setLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    if (authBusy) return;
    setLoginModalOpen(false);
    setAuthError('');
    setLoginPrompt('');
    setLoginMode('login');
    pendingActionRef.current = null;
  }, [authBusy]);

  const completeAuth = useCallback((data) => {
    setUser(data.user);
    setLoginModalOpen(false);
    setLoginPrompt('');
    setLoginMode('login');
    const emailNote = data.emailStatus?.sent ? ' Check your inbox for an email from Foodie.' : '';
    notify(data.isNewUser
      ? `Welcome to Foodie, ${data.user.name}!${emailNote}`
      : `Welcome back, ${data.user.name}!`);
    const next = pendingActionRef.current;
    pendingActionRef.current = null;
    if (next) next(data.user);
    return data;
  }, [notify]);

  const runAuthRequest = async (fn) => {
    setAuthBusy(true);
    setAuthError('');
    try {
      return await fn();
    } catch (err) {
      const msg = err.message || 'Authentication failed. Please try again.';
      setAuthError(msg);
      throw err;
    } finally {
      setAuthBusy(false);
    }
  };

  const loginWithGoogle = (credential) =>
    runAuthRequest(async () => {
      const data = await api('/auth/google', { method: 'POST', body: { credential } });
      return completeAuth(data);
    });

  const loginWithEmail = ({ email, password, rememberMe }) =>
    runAuthRequest(async () => {
      const data = await api('/auth/login', { method: 'POST', body: { email, password, rememberMe } });
      return completeAuth(data);
    });

  const registerWithEmail = ({ name, email, password }) =>
    runAuthRequest(async () => {
      const data = await api('/auth/register', { method: 'POST', body: { name, email, password } });
      return completeAuth(data);
    });

  const requestPasswordReset = (email) =>
    runAuthRequest(async () => api('/auth/forgot-password', { method: 'POST', body: { email } }));

  const resetPasswordWithToken = (token, password) =>
    runAuthRequest(async () => api(`/auth/reset-password/${encodeURIComponent(token)}`, {
      method: 'POST',
      body: { password },
    }));

  const logout = async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    pendingActionRef.current = null;
    notify('You have been logged out');
  };

  /* behaviour tracking (feeds the AI dashboard) */
  const track = useCallback((type, data = {}) => {
    setEvents((p) => [...p, { type, ...data, ts: Date.now() }].slice(-500));
    api('/events', { method: 'POST', body: { sessionId, type, data } }).catch(() => {});
  }, [sessionId]);
  const addEvents = (list) => setEvents((p) => [...p, ...list].slice(-500));
  const clearEvents = () => setEvents([]);

  /* cart */
  const applyAddToCart = (item) => {
    if (cart.length && cart[0].restaurantId !== item.restaurantId &&
      !window.confirm('Your cart has items from another restaurant. Clear it and add this item?')) return;
    const base = cart.length && cart[0].restaurantId !== item.restaurantId ? [] : cart;
    const key = item.dishId + '|' + item.options.join(',');
    const found = base.find((i) => i.key === key);
    setCart(found ? base.map((i) => (i.key === key ? { ...i, qty: i.qty + item.qty } : i)) : [...base, { ...item, key }]);
    notify(`${item.name} added to cart`);
  };

  const addToCart = (item) => {
    if (!user) {
      openLoginModal('Sign in to add dishes to your cart and place orders.', () => applyAddToCart(item));
      return false;
    }
    applyAddToCart(item);
    return true;
  };

  const changeQty = (key, d) => setCart((p) => p.map((i) => (i.key === key ? { ...i, qty: i.qty + d } : i)).filter((i) => i.qty > 0));
  const clearCart = () => setCart([]);

  /* wishlist */
  const isWished = (type, id) => wishlist.some((w) => w.type === type && w.id === id);
  const applyToggleWish = (obj) => {
    const was = isWished(obj.type, obj.id);
    setWishlist((p) => (was ? p.filter((w) => !(w.type === obj.type && w.id === obj.id)) : [...p, obj]));
    notify(was ? 'Removed from wishlist' : 'Added to wishlist ❤️');
  };

  const toggleWish = (obj) => {
    if (!user) {
      openLoginModal('Sign in to save restaurants and dishes to your wishlist.', () => applyToggleWish(obj));
      return;
    }
    applyToggleWish(obj);
  };

  return (
    <Ctx.Provider value={{
      user, authLoading, authBusy, authError, setAuthError,
      loginModalOpen, loginPrompt, loginMode, setLoginMode, openLoginModal, closeLoginModal,
      loginWithGoogle, loginWithEmail, registerWithEmail, requestPasswordReset, resetPasswordWithToken, logout,
      cart, addToCart, changeQty, clearCart,
      wishlist, isWished, toggleWish,
      city, setCity, events, track, addEvents, clearEvents, sessionId, notify,
    }}>
      {children}
      {toast && <div className="toast">{toast}</div>}
    </Ctx.Provider>
  );
}
