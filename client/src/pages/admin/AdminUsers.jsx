import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../hooks/useApp';

const inr = (n) => '₹' + (Number(n) || 0).toLocaleString('en-IN');
const STATUS_LABEL = {
  pending: 'Pending', confirmed: 'Confirmed', preparing: 'Preparing',
  out_for_delivery: 'Out for Delivery', delivered: 'Delivered', cancelled: 'Cancelled',
};

export default function AdminUsers() {
  const { notify } = useApp();
  const [data, setData] = useState({ users: [], total: 0, page: 1, pages: 1 });
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [detail, setDetail] = useState(null);

  const load = (p = page) => {
    setLoading(true); setErr('');
    const qs = new URLSearchParams({ page: p });
    if (q) qs.set('q', q);
    api('/admin/users?' + qs).then(setData).catch((e) => setErr(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => load(1), []); // eslint-disable-line react-hooks/exhaustive-deps

  const openDetail = (u) => {
    api(`/admin/users/${u._id}`).then(setDetail).catch((e) => notify(e.message));
  };

  return (
    <div>
      <div className="row between wrap page-head">
        <div><h1>Users</h1><p className="muted">{data.total} registered accounts.</p></div>
      </div>

      <div className="card pad">
        <div className="row gap" style={{ marginBottom: 12 }}>
          <input placeholder="🔍 Search by name or email…" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 320 }} onKeyDown={(e) => e.key === 'Enter' && load(1)} />
          <button className="btn ghost sm" onClick={() => load(1)}>Search</button>
        </div>
        {err && <div className="alert">⚠️ {err}</div>}
        {loading ? <p className="muted">Loading…</p> : data.users.length === 0 ? (
          <p className="muted center" style={{ padding: 30 }}>No users found.</p>
        ) : (
          <>
            <div className="atable-wrap">
              <table className="atable">
                <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Provider</th><th>Joined</th><th>Orders</th><th></th></tr></thead>
                <tbody>
                  {data.users.map((u) => (
                    <tr key={u._id}>
                      <td><b>{u.name}</b></td>
                      <td>{u.email}</td>
                      <td><span className={'tag ' + ((u.role || 'user') === 'admin' ? 'high' : 'low')}>{u.role || 'user'}</span></td>
                      <td><small className="muted">{(u.authProvider || []).join(', ')}</small></td>
                      <td><small>{new Date(u.createdAt).toLocaleDateString()}</small></td>
                      <td><b>{u.orderCount ?? 0}</b></td>
                      <td><button className="btn xs ghost" onClick={() => openDetail(u)}>Details</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.pages > 1 && (
              <div className="row gap center" style={{ marginTop: 14 }}>
                <button className="btn ghost sm" disabled={page <= 1} onClick={() => { setPage(page - 1); load(page - 1); }}>← Prev</button>
                <span className="muted small">Page {data.page} of {data.pages}</span>
                <button className="btn ghost sm" disabled={page >= data.pages} onClick={() => { setPage(page + 1); load(page + 1); }}>Next →</button>
              </div>
            )}
          </>
        )}
      </div>

      {detail && (
        <div className="modal-bg" onClick={() => setDetail(null)}>
          <div className="modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="close" onClick={() => setDetail(null)}>✕</button>
            <h3 style={{ marginTop: 0 }}>{detail.user.name}</h3>
            <div className="rline"><b>Email:</b> {detail.user.email}<br /><b>Role:</b> {detail.user.role || 'user'} · <b>Joined:</b> {new Date(detail.user.createdAt).toLocaleDateString()}</div>
            <h4>Order history ({detail.orders.length})</h4>
            {detail.orders.length === 0 && <p className="muted">No orders yet.</p>}
            {detail.orders.map((o) => (
              <div key={o._id} className="rline row between wrap gap">
                <div><b>{o.restaurantName}</b><br /><small className="muted">#{o._id.slice(-6).toUpperCase()} · {new Date(o.createdAt).toLocaleDateString()}</small></div>
                <div className="row gap"><span className="tag mid">{STATUS_LABEL[o.status] || o.status}</span><b>{inr(o.total)}</b></div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

