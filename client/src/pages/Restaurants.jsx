import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useApp } from '../hooks/useApp';
import RestaurantCard from '../components/RestaurantCard.jsx';

const CUISINES = ['Pizza', 'Burger', 'Biryani', 'Chinese', 'South Indian', 'North Indian', 'Desserts', 'Healthy', 'Street Food'];

export default function Restaurants() {
  const [sp, setSp] = useSearchParams();
  const { wishlist, track } = useApp();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [showF, setShowF] = useState(false);
  const f = {
    search: sp.get('search') || '', cuisine: sp.get('cuisine') || '', minRating: sp.get('minRating') || '',
    maxDistance: sp.get('maxDistance') || '', price: sp.get('price') || '', open: sp.get('open') || '', sort: sp.get('sort') || 'popular',
  };
  const wishOnly = sp.get('wishlist') === '1';
  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }); };

  useEffect(() => {
    setLoading(true);
    setErr('');
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString();
    api('/restaurants?' + qs)
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch((e) => { setErr(e.message); setList([]); })
      .finally(() => setLoading(false));
    // eslint-disable-next-line
  }, [sp]);

  const shown = wishOnly ? list.filter((r) => wishlist.some((w) => w.type === 'restaurant' && w.id === r._id)) : list;
  const pickCuisine = (c) => { if (c) track('cuisine_click', { cuisine: c }); set('cuisine', c); };

  return (
    <div className="container">
      <div className="row between page-head">
        <h1>{wishOnly ? '❤️ Wishlist restaurants' : f.search ? `Results for “${f.search}”` : 'Restaurants near you'}</h1>
        <button className="btn ghost filter-toggle" onClick={() => setShowF(!showF)}>⚙️ Filters</button>
      </div>
      <div className="listing">
        <aside className={'filters card' + (showF ? ' show' : '')}>
          <h3>Filters</h3>
          <label>Sort by
            <select value={f.sort} onChange={(e) => set('sort', e.target.value)}>
              <option value="popular">Popularity</option><option value="rating">Rating</option>
              <option value="time">Delivery time</option><option value="distance">Distance</option>
            </select></label>
          <label>Cuisine
            <select value={f.cuisine} onChange={(e) => pickCuisine(e.target.value)}>
              <option value="">All cuisines</option>{CUISINES.map((c) => <option key={c}>{c}</option>)}
            </select></label>
          <label>Minimum rating
            <select value={f.minRating} onChange={(e) => set('minRating', e.target.value)}>
              <option value="">Any</option><option value="4">4.0+</option><option value="4.3">4.3+</option><option value="4.5">4.5+</option>
            </select></label>
          <label>Distance
            <select value={f.maxDistance} onChange={(e) => set('maxDistance', e.target.value)}>
              <option value="">Any</option><option value="2">Within 2 km</option><option value="5">Within 5 km</option><option value="8">Within 8 km</option>
            </select></label>
          <label>Price range
            <select value={f.price} onChange={(e) => set('price', e.target.value)}>
              <option value="">Any</option><option value="1">₹ Budget</option><option value="2">₹₹ Mid</option><option value="3">₹₹₹ Premium</option>
            </select></label>
          <label className="check"><input type="checkbox" checked={f.open === 'true'} onChange={(e) => set('open', e.target.checked ? 'true' : '')} /> Available now (open)</label>
          <button className="btn ghost" onClick={() => setSp({})}>Clear all</button>
        </aside>
        <section className="results">
          {err && <div className="alert">⚠️ {err}</div>}
          {loading ? <div className="empty">Loading…</div> : shown.length === 0 ? <div className="empty">No restaurants match your filters 🍽️</div>
            : <div className="grid two">{shown.map((r) => <RestaurantCard key={r._id} r={r} />)}</div>}
        </section>
      </div>
    </div>
  );
}
