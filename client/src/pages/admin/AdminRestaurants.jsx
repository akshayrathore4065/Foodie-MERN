import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiUpload } from '../../services/api';
import { useApp } from '../../hooks/useApp';

const EMPTY = {
  name: '', emoji: '🍽️', cuisine: '', rating: '', reviewsCount: '', deliveryTime: '',
  priceRange: '', offer: '', distance: '', isOpen: true, address: '', description: '', image: '',
};

export default function AdminRestaurants() {
  const { notify } = useApp();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | restaurant object
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');

  const load = () => {
    setLoading(true); setErr('');
    api('/admin/restaurants').then(setRows).catch((e) => setErr(e.message)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const filtered = rows.filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase()) || (r.cuisine || []).join(' ').toLowerCase().includes(q.toLowerCase()));

  const openNew = () => { setEditing('new'); setForm(EMPTY); setFile(null); setFormErr(''); };
  const openEdit = (r) => {
    setEditing(r);
    setForm({
      name: r.name || '', emoji: r.emoji || '🍽️', cuisine: (r.cuisine || []).join(', '),
      rating: r.rating ?? '', reviewsCount: r.reviewsCount ?? '', deliveryTime: r.deliveryTime ?? '',
      priceRange: r.priceRange ?? '', offer: r.offer || '', distance: r.distance ?? '',
      isOpen: !!r.isOpen, address: r.address || '', description: r.description || '', image: r.image || '',
    });
    setFile(null); setFormErr('');
  };

  const save = async (e) => {
    e.preventDefault();
    setFormErr('');
    if (!form.name.trim()) return setFormErr('Restaurant name is required.');
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'cuisine') fd.append(k, v);
        else if (k === 'isOpen') fd.append(k, v ? 'true' : 'false');
        else if (v !== '' && v != null) fd.append(k, v);
      });
      if (file) fd.append('image', file);
      if (editing === 'new') await apiUpload('/admin/restaurants', fd);
      else await apiUpload(`/admin/restaurants/${editing._id}`, fd, 'PUT');
      notify(editing === 'new' ? 'Restaurant added' : 'Restaurant updated');
      setEditing(null); load();
    } catch (ex) { setFormErr(ex.message); }
    finally { setBusy(false); }
  };

  const remove = async (r) => {
    if (!window.confirm(`Delete "${r.name}" and all its menu items? This cannot be undone.`)) return;
    try {
      await api(`/admin/restaurants/${r._id}`, { method: 'DELETE' });
      notify('Restaurant deleted'); load();
    } catch (e) { notify(e.message); }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  return (
    <div>
      <div className="row between wrap page-head">
        <div><h1>Restaurants</h1><p className="muted">{rows.length} restaurants on Foodie.</p></div>
        <button className="btn" onClick={openNew}>+ Add Restaurant</button>
      </div>

      <div className="card pad">
        <input placeholder="🔍 Search restaurants…" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 320 }} />
        {err && <div className="alert">⚠️ {err}</div>}
        {loading ? <p className="muted">Loading…</p> : filtered.length === 0 ? (
          <p className="muted center" style={{ padding: 30 }}>No restaurants found.</p>
        ) : (
          <div className="atable-wrap">
            <table className="atable">
              <thead><tr><th>Restaurant</th><th>Cuisine</th><th>Rating</th><th>Items</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r._id}>
                    <td><b>{r.name}</b><br /><small className="muted">{r.address}</small></td>
                    <td>{(r.cuisine || []).join(', ')}</td>
                    <td>⭐ {r.rating ?? '—'}</td>
                    <td>{(r.menu || []).length}</td>
                    <td><span className={'tag ' + (r.isOpen ? 'vhigh' : 'low')}>{r.isOpen ? 'Open' : 'Closed'}</span></td>
                    <td className="row gap">
                      <button className="btn xs ghost" onClick={() => openEdit(r)}>Edit</button>
                      <LinkMenu restaurantId={r._id} />
                      <button className="btn xs ghost" style={{ color: '#dc2626' }} onClick={() => remove(r)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div className="modal-bg" onClick={() => !busy && setEditing(null)}>
          <div className="modal" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="close" onClick={() => setEditing(null)} disabled={busy}>✕</button>
            <h3 style={{ marginTop: 0 }}>{editing === 'new' ? 'Add Restaurant' : `Edit — ${editing.name}`}</h3>
            {formErr && <div className="alert">⚠️ {formErr}</div>}
            <form className="form" onSubmit={save}>
              <div className="admin-form-grid">
                <label className="field-label">Name *<input value={form.name} onChange={set('name')} required /></label>
                <label className="field-label">Emoji<input value={form.emoji} onChange={set('emoji')} maxLength={4} /></label>
                <label className="field-label">Cuisines (comma separated)<input value={form.cuisine} onChange={set('cuisine')} placeholder="Pizza, Burger" /></label>
                <label className="field-label">Address<input value={form.address} onChange={set('address')} /></label>
                <label className="field-label">Rating<input type="number" step="0.1" min="0" max="5" value={form.rating} onChange={set('rating')} /></label>
                <label className="field-label">Reviews count<input type="number" min="0" value={form.reviewsCount} onChange={set('reviewsCount')} /></label>
                <label className="field-label">Delivery time (min)<input type="number" min="0" value={form.deliveryTime} onChange={set('deliveryTime')} /></label>
                <label className="field-label">Price range (1-4)<input type="number" min="1" max="4" value={form.priceRange} onChange={set('priceRange')} /></label>
                <label className="field-label">Distance (km)<input type="number" step="0.1" min="0" value={form.distance} onChange={set('distance')} /></label>
                <label className="field-label">Offer text<input value={form.offer} onChange={set('offer')} placeholder="20% OFF" /></label>
                <label className="field-label">Image upload<input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} /></label>
                <label className="check" style={{ alignSelf: 'end', paddingBottom: 8 }}>
                  <input type="checkbox" checked={form.isOpen} onChange={set('isOpen')} /> Currently open
                </label>
              </div>
              <label className="field-label">Description<textarea rows={3} value={form.description} onChange={set('description')} /></label>
              {(form.image || file) && (
                <div className="row gap" style={{ alignItems: 'center' }}>
                  <img src={file ? URL.createObjectURL(file) : form.image} alt="preview" style={{ width: 72, height: 48, objectFit: 'cover', borderRadius: 8 }} />
                  <small className="muted">{file ? file.name : 'Current image'}</small>
                </div>
              )}
              <div className="row gap" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" className="btn ghost" onClick={() => setEditing(null)} disabled={busy}>Cancel</button>
                <button type="submit" className="btn" disabled={busy}>{busy ? 'Saving…' : editing === 'new' ? 'Add Restaurant' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function LinkMenu({ restaurantId }) {
  return <Link className="btn xs ghost" to={`/admin/menu?restaurant=${restaurantId}`}>Menu</Link>;
}
