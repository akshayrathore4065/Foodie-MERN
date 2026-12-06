import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, apiUpload } from '../../services/api';
import { useApp } from '../../hooks/useApp';

const EMPTY = { restaurantId: '', name: '', category: '', price: '', veg: true, available: true, description: '', emoji: '🍽️', rating: '', image: '' };

export default function AdminMenu() {
  const { notify } = useApp();
  const [params] = useSearchParams();
  const [items, setItems] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [restaurantId, setRestaurantId] = useState(params.get('restaurant') || '');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | item
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState('');

  const load = () => {
    setLoading(true); setErr('');
    const qs = new URLSearchParams();
    if (restaurantId) qs.set('restaurantId', restaurantId);
    if (q) qs.set('q', q);
    api('/admin/menu?' + qs).then(setItems).catch((e) => setErr(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { api('/admin/restaurants').then(setRestaurants).catch(() => {}); }, []);
  useEffect(load, [restaurantId]); // eslint-disable-line react-hooks/exhaustive-deps

  const openNew = () => {
    setEditing('new');
    setForm({ ...EMPTY, restaurantId: restaurantId || restaurants[0]?._id || '' });
    setFile(null); setFormErr('');
  };
  const openEdit = (it) => {
    setEditing(it);
    setForm({
      restaurantId: it.restaurantId, name: it.name || '', category: it.category || '',
      price: it.price ?? '', veg: it.veg !== false, available: it.available !== false, description: it.description || '',
      emoji: it.emoji || '🍽️', rating: it.rating ?? '', image: it.image || '',
    });
    setFile(null); setFormErr('');
  };

  const save = async (e) => {
    e.preventDefault();
    setFormErr('');
    if (!form.restaurantId) return setFormErr('Please choose a restaurant.');
    if (!form.name.trim()) return setFormErr('Food item name is required.');
    if (form.price === '' || Number(form.price) < 0) return setFormErr('Enter a valid price.');
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k === 'veg' || k === 'available') fd.append(k, v ? 'true' : 'false');
        else if (v !== '' && v != null) fd.append(k, v);
      });
      if (file) fd.append('image', file);
      if (editing === 'new') await apiUpload(`/admin/restaurants/${form.restaurantId}/menu`, fd);
      else await apiUpload(`/admin/restaurants/${editing.restaurantId}/menu/${editing.itemId}`, fd, 'PUT');
      notify(editing === 'new' ? 'Food item added' : 'Food item updated');
      setEditing(null); load();
    } catch (ex) { setFormErr(ex.message); }
    finally { setBusy(false); }
  };

  const remove = async (it) => {
    if (!window.confirm(`Delete "${it.name}" from ${it.restaurantName}?`)) return;
    try {
      await api(`/admin/restaurants/${it.restaurantId}/menu/${it.itemId}`, { method: 'DELETE' });
      notify('Food item deleted'); load();
    } catch (e) { notify(e.message); }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const restName = (id) => restaurants.find((r) => r._id === id)?.name || '';

  return (
    <div>
      <div className="row between wrap page-head">
        <div><h1>Food / Menu</h1><p className="muted">{items.length} items{restaurantId ? ` at ${restName(restaurantId)}` : ' across all restaurants'}.</p></div>
        <button className="btn" onClick={openNew}>+ Add Food Item</button>
      </div>

      <div className="card pad">
        <div className="row gap wrap" style={{ marginBottom: 12 }}>
          <select value={restaurantId} onChange={(e) => setRestaurantId(e.target.value)} style={{ maxWidth: 260 }}>
            <option value="">All restaurants</option>
            {restaurants.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
          </select>
          <input placeholder="🔍 Search items…" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 260 }} onKeyDown={(e) => e.key === 'Enter' && load()} />
          <button className="btn ghost sm" onClick={load}>Search</button>
        </div>
        {err && <div className="alert">⚠️ {err}</div>}
        {loading ? <p className="muted">Loading…</p> : items.length === 0 ? (
          <p className="muted center" style={{ padding: 30 }}>No food items found.</p>
        ) : (
          <div className="atable-wrap">
            <table className="atable">
              <thead><tr><th>Item</th><th>Restaurant</th><th>Category</th><th>Price</th><th>Veg</th><th>Actions</th></tr></thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.itemId}>
                    <td><b>{it.name}</b><br /><small className="muted">{it.description || ''}</small></td>
                    <td>{it.restaurantName}</td>
                    <td>{it.category || '—'}</td>
                    <td>₹{it.price}</td>
                    <td>{it.veg ? '🟢' : '🔴'}</td>
                    <td className="row gap">
                      <button className="btn xs ghost" onClick={() => openEdit(it)}>Edit</button>
                      <button className="btn xs ghost" style={{ color: '#dc2626' }} onClick={() => remove(it)}>Delete</button>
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
          <div className="modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <button type="button" className="close" onClick={() => setEditing(null)} disabled={busy}>✕</button>
            <h3 style={{ marginTop: 0 }}>{editing === 'new' ? 'Add Food Item' : `Edit — ${editing.name}`}</h3>
            {formErr && <div className="alert">⚠️ {formErr}</div>}
            <form className="form" onSubmit={save}>
              <label className="field-label">Restaurant *
                <select value={form.restaurantId} onChange={set('restaurantId')} disabled={editing !== 'new'}>
                  <option value="">Select restaurant…</option>
                  {restaurants.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
                </select>
              </label>
              <div className="admin-form-grid">
                <label className="field-label">Name *<input value={form.name} onChange={set('name')} required /></label>
                <label className="field-label">Category<input value={form.category} onChange={set('category')} placeholder="Burgers" /></label>
                <label className="field-label">Price (₹) *<input type="number" min="0" step="1" value={form.price} onChange={set('price')} required /></label>
                <label className="field-label">Rating<input type="number" step="0.1" min="0" max="5" value={form.rating} onChange={set('rating')} /></label>
                <label className="field-label">Emoji<input value={form.emoji} onChange={set('emoji')} maxLength={4} /></label>
                <label className="field-label">Image upload<input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} /></label>
              </div>
              <div className="row gap wrap">
                <label className="check"><input type="checkbox" checked={form.veg} onChange={set('veg')} /> Vegetarian</label>
                <label className="check"><input type="checkbox" checked={form.available} onChange={set('available')} /> Available for order</label>
              </div>
              <label className="field-label">Description<textarea rows={2} value={form.description} onChange={set('description')} /></label>
              {(form.image || file) && (
                <div className="row gap" style={{ alignItems: 'center' }}>
                  <img src={file ? URL.createObjectURL(file) : form.image} alt="preview" style={{ width: 72, height: 48, objectFit: 'cover', borderRadius: 8 }} />
                  <small className="muted">{file ? file.name : 'Current image'}</small>
                </div>
              )}
              <div className="row gap" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
                <button type="button" className="btn ghost" onClick={() => setEditing(null)} disabled={busy}>Cancel</button>
                <button type="submit" className="btn" disabled={busy}>{busy ? 'Saving…' : editing === 'new' ? 'Add Item' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
