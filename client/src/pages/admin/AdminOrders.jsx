import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../hooks/useApp';

const STATUSES = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
const LABEL = {
  pending: 'Pending', confirmed: 'Confirmed', preparing: 'Preparing',
  out_for_delivery: 'Out for Delivery', delivered: 'Delivered', cancelled: 'Cancelled',
};
const inr = (n) => '₹' + (Number(n) || 0).toLocaleString('en-IN');

export default function AdminOrders() {
  const { notify } = useApp();
  const [data, setData] = useState({ orders: [], total: 0, page: 1, pages: 1 });
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [detail, setDetail] = useState(null);

  const load = (p = page) => {
    setLoading(true); setErr('');
    const qs = new URLSearchParams({ page: p });
    if (status) qs.set('status', status);
    if (q) qs.set('q', q);
    api('/admin/orders?' + qs).then(setData).catch((e) => setErr(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { load(1); setPage(1); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateStatus = async (o, s) => {
    try {
      await api(`/admin/orders/${o._id}/status`, { method: 'PATCH', body: { status: s } });
      notify(`Order #${o._id.slice(-6).toUpperCase()} → ${LABEL[s]}`);
      setDetail((d) => (d && d._id === o._id ? { ...d, status: s } : d));
      load();
    } catch (e) { notify(e.message); }
  };

  const openDetail = (o) => {
    api(`/admin/orders/${o._id}`).then(setDetail).catch((e) => notify(e.message));
  };

  return (
    <div>
      <div className="row between wrap page-head">
        <div><h1>Orders</h1><p className="muted">{data.total} total orders.</p></div>
      </div>

      <div className="card pad">
        <div className="row gap wrap" style={{ marginBottom: 12 }}>
          <input placeholder="🔍 Search restaurant, customer, phone, item…" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 320 }} onKeyDown={(e) => e.key === 'Enter' && load(1)} />
          <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 200 }}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
          </select>
          <button className="btn ghost sm" onClick={() => load(1)}>Search</button>
        </div>
        {err && <div className="alert">⚠️ {err}</div>}
        {loading ? <p className="muted">Loading…</p> : data.orders.length === 0 ? (
          <p className="muted center" style={{ padding: 30 }}>No orders match your filters.</p>
        ) : (
          <>
            <div className="atable-wrap">
              <table className="atable">
                <thead><tr><th>Order</th><th>Restaurant</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  {data.orders.map((o) => (
                    <tr key={o._id}>
                      <td><b>#{o._id.slice(-6).toUpperCase()}</b><br /><small className="muted">{new Date(o.createdAt).toLocaleString()}</small></td>
                      <td>{o.restaurantName}</td>
                      <td>{o.userId?.name || o.address?.name || 'Guest'}<br /><small className="muted">{o.address?.phone || ''}</small></td>
                      <td><small>{(o.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')}</small></td>
                      <td><b>{inr(o.total)}</b></td>
                      <td>
                        <select value={o.status || 'pending'} onChange={(e) => updateStatus(o, e.target.value)}>
                          {STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
                        </select>
                      </td>
                      <td><button className="btn xs ghost" onClick={() => openDetail(o)}>Details</button></td>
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
            <h3 style={{ marginTop: 0 }}>Order #{detail._id.slice(-6).toUpperCase()}</h3>
            <div className="rline"><b>{detail.restaurantName}</b> · {new Date(detail.createdAt).toLocaleString()}</div>
            <div className="rline">
              <b>Customer:</b> {detail.userId?.name || detail.address?.name || 'Guest'} ({detail.userId?.email || 'no account'})<br />
              <b>Delivery:</b> {detail.address?.line}, {detail.address?.city} {detail.address?.pincode} · 📞 {detail.address?.phone}
            </div>
            <div className="rline">
              <b>Items:</b>
              {(detail.items || []).map((i, k) => <div key={k} className="row between"><span>{i.qty} × {i.name} <small className="muted">{(i.options || []).join(', ')}</small></span><span>{inr(i.price * i.qty)}</span></div>)}
            </div>
            <div className="rline">
              <div className="row between"><span>Subtotal</span><span>{inr(detail.subtotal)}</span></div>
              <div className="row between"><span>Discount {detail.coupon && `(${detail.coupon})`}</span><span>−{inr(detail.discount)}</span></div>
              <div className="row between"><span>Delivery fee</span><span>{inr(detail.deliveryFee)}</span></div>
              <div className="row between"><span>Tax</span><span>{inr(detail.tax)}</span></div>
              <div className="row between"><b>Total ({(detail.payment || '').toUpperCase()})</b><b>{inr(detail.total)}</b></div>
            </div>
            <label className="field-label">Update status
              <select value={detail.status || 'pending'} onChange={(e) => updateStatus(detail, e.target.value)}>
                {STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
              </select>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
