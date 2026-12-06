import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useApp } from '../../hooks/useApp';

const STATUS_LABEL = {
  pending: 'Pending', confirmed: 'Confirmed', preparing: 'Preparing',
  out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled',
};

const inr = (n) => '₹' + (Number(n) || 0).toLocaleString('en-IN');

function Bars({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return rows.length ? rows.map(([k, v]) => (
    <div key={k} className="bar"><span>{k}</span><div><i style={{ width: `${(v / max) * 100}%` }} /></div><em>{v}</em></div>
  )) : <p className="muted">No data yet.</p>;
}

export default function AdminDashboard() {
  const { notify } = useApp();
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api('/admin/stats').then(setS).catch((e) => setErr(e.message));
  }, []);

  if (err) return <div className="alert">⚠️ {err}</div>;
  if (!s) return <div className="container empty">Loading dashboard…</div>;

  const statusRows = Object.entries(STATUS_LABEL).map(([k, label]) => [
    label, s.ordersByStatus.find((r) => r._id === k)?.count || 0,
  ]);
  const dayRows = (s.revenueLast7Days || []).map((d) => [d._id.slice(5), d.orders]);
  const maxDay = Math.max(1, ...(s.revenueLast7Days || []).map((d) => d.revenue));

  const cards = [
    ['👥 Total Users', s.totalUsers],
    ['🍽️ Restaurants', s.totalRestaurants],
    ['🍔 Food Items', s.totalFoodItems],
    ['🧾 Total Orders', s.totalOrders],
    ['💰 Revenue', inr(s.totalRevenue)],
    ['⏳ Pending Orders', s.pendingOrders],
  ];

  return (
    <div>
      <div className="row between wrap page-head">
        <div><h1>Admin Dashboard</h1><p className="muted">Live stats from your Foodie database.</p></div>
      </div>

      <div className="admin-stats">
        {cards.map(([label, val]) => (
          <div key={label} className="card pad admin-stat"><span className="muted small">{label}</span><b>{val}</b></div>
        ))}
      </div>

      <div className="admin-cols">
        <div className="card pad">
          <h3>Orders by status</h3>
          <Bars rows={statusRows} />
        </div>
        <div className="card pad">
          <h3>Orders — last 7 days</h3>
          {dayRows.length ? dayRows.map(([k, v]) => (
            <div key={k} className="bar"><span>{k}</span><div><i style={{ width: `${(v / Math.max(1, ...dayRows.map((r) => r[1]))) * 100}%` }} /></div><em>{v}</em></div>
          )) : <p className="muted">No orders in the last 7 days.</p>}
          <h3 style={{ marginTop: 18 }}>Revenue — last 7 days</h3>
          {(s.revenueLast7Days || []).length ? s.revenueLast7Days.map((d) => (
            <div key={d._id} className="bar"><span>{d._id.slice(5)}</span><div><i style={{ width: `${(d.revenue / maxDay) * 100}%` }} /></div><em>{inr(d.revenue)}</em></div>
          )) : <p className="muted">No revenue yet.</p>}
        </div>
      </div>

      <div className="admin-cols">
        <div className="card pad">
          <div className="row between"><h3 style={{ marginTop: 0 }}>Recent orders</h3><Link to="/admin/orders" className="link small">View all →</Link></div>
          {(s.recentOrders || []).length === 0 && <p className="muted">No orders yet.</p>}
          {s.recentOrders.map((o) => (
            <div key={o._id} className="rline">
              <div className="row between wrap gap">
                <div><b>{o.restaurantName}</b><br /><small className="muted">{o.userId?.name || 'Guest'} · {new Date(o.createdAt).toLocaleDateString()}</small></div>
                <div className="row gap"><span className="tag mid">{STATUS_LABEL[o.status] || o.status}</span><b>{inr(o.total)}</b></div>
              </div>
            </div>
          ))}
        </div>
        <div className="card pad">
          <div className="row between"><h3 style={{ marginTop: 0 }}>Recent users</h3><Link to="/admin/users" className="link small">View all →</Link></div>
          {(s.recentUsers || []).length === 0 && <p className="muted">No users yet.</p>}
          {s.recentUsers.map((u) => (
            <div key={u._id} className="rline row between">
              <div><b>{u.name}</b><br /><small className="muted">{u.email}</small></div>
              <span className={'tag ' + ((u.role || 'user') === 'admin' ? 'high' : 'low')}>{u.role || 'user'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
