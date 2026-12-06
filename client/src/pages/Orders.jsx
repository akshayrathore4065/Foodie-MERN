import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useApp } from '../hooks/useApp';
import GoogleAuthButton from '../components/GoogleAuthButton.jsx';

const STATUS_LABEL = {
  pending: 'Order placed',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export default function Orders() {
  const { user, authLoading, openLoginModal } = useApp();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setLoading(false); return; }
    setLoading(true);
    setErr('');
    api('/orders/my')
      .then((d) => setOrders(Array.isArray(d) ? d : []))
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  if (authLoading || loading) return <div className="container empty">Loading your orders…</div>;

  if (!user) {
    return (
      <div className="container narrow">
        <div className="card pad center auth-gate">
          <div className="emoji-xl">📦</div>
          <h2>Sign in to view your orders</h2>
          <p className="muted">Track your active deliveries and view your past Foodie orders.</p>
          <div className="auth-action row gap wrap">
            <button type="button" className="btn" onClick={() => openLoginModal('Sign in to view your orders.')}>Sign in / Create account</button>
            <GoogleAuthButton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container narrow">
      <div className="row between page-head">
        <h1>My Orders</h1>
        <Link to="/restaurants" className="btn sm">Order food</Link>
      </div>

      {err && <div className="alert">⚠️ {err}</div>}

      {orders.length === 0 ? (
        <div className="card pad empty">
          <div className="emoji-xl">🍽️</div>
          <h3>No orders yet</h3>
          <p className="muted">When you place an order, it will appear here with live tracking.</p>
          <Link to="/restaurants" className="btn">Browse restaurants</Link>
        </div>
      ) : (
        <div className="form">
          {orders.map((o) => (
            <div key={o._id} className="card pad">
              <div className="row between wrap gap">
                <div>
                  <h3 style={{ margin: 0 }}>{o.restaurantName}</h3>
                  <small className="muted">
                    Order #{o._id.slice(-6).toUpperCase()} · {new Date(o.createdAt).toLocaleString()}
                  </small>
                </div>
                <span className={'tag ' + (o.status === 'delivered' ? 'vhigh' : o.status === 'cancelled' ? 'low' : 'mid')}>
                  {STATUS_LABEL[o.status] || o.status}
                </span>
              </div>
              <p className="muted small" style={{ margin: '10px 0' }}>
                {(o.items || []).map((i) => `${i.qty} × ${i.name}`).join(', ')}
              </p>
              <div className="row between">
                <b>Total: ₹{o.total} ({(o.payment || 'N/A').toUpperCase()})</b>
                <Link to={`/checkout?order=${o._id}`} className="link">Track order →</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
