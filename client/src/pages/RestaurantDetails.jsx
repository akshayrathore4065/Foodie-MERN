import { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useApp } from '../hooks/useApp';

export default function RestaurantDetails() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const { track, addToCart, isWished, toggleWish, cart } = useApp();
  const [r, setR] = useState(null);
  const [err, setErr] = useState('');
  const [cat, setCat] = useState('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [dish, setDish] = useState(null);

  useEffect(() => {
    setR(null);
    setErr('');
    setDish(null);
    api('/restaurants/' + id).then((data) => {
      setR(data);
      track('view_restaurant', { restaurantId: data._id, restaurantName: data.name, emoji: data.emoji, cuisine: data.cuisine?.[0] });
      const d = (data.menu || []).find((m) => m._id === sp.get('dish'));
      if (d) openDish(data, d);
    }).catch((e) => setErr(e.message));
    // eslint-disable-next-line
  }, [id]);

  const ctx = (rest, d) => ({ restaurantId: rest._id, restaurantName: rest.name, emoji: rest.emoji, cuisine: rest.cuisine[0], dish: d.name, category: d.category, veg: d.veg, price: d.price });
  const openDish = (rest, d) => { setDish(d); track('view_dish', ctx(rest, d)); };

  if (err) return <div className="container empty">{err}</div>;
  if (!r) return <div className="container empty">Loading…</div>;
  const menuItems = (r.menu || []).filter((m) => m.available !== false);
  const cats = ['All', ...new Set(menuItems.map((m) => m.category))];
  const items = menuItems.filter((m) => (cat === 'All' || m.category === cat) && (!vegOnly || m.veg));
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  return (
    <div className="container">
      <div className="card profile">
        {r.image
          ? <img src={r.image} alt={r.name} style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 14, flexShrink: 0 }} />
          : <span className="emoji-xl">{r.emoji}</span>}
        <div className="grow">
          <div className="row between"><h1>{r.name}</h1>
            <button className="btn ghost" onClick={() => toggleWish({ type: 'restaurant', id: r._id, name: r.name, emoji: r.emoji })}>{isWished('restaurant', r._id) ? '❤️ Saved' : '🤍 Save'}</button></div>
          <p className="muted">{r.cuisine.join(' • ')} · {r.address}</p>
          <div className="row meta wrap">
            <span className="rating">★ {r.rating} ({r.reviewsCount}+ ratings)</span><span>⏱ {r.deliveryTime} min</span>
            <span>📍 {r.distance} km</span><span>{'₹'.repeat(r.priceRange)}</span>
            <span className={r.isOpen ? 'open' : 'shut'}>{r.isOpen ? '● Open now' : '● Closed'}</span>
          </div>
          {r.offer && <div className="offer-bar">🏷️ {r.offer}</div>}
        </div>
      </div>

      <div className="row between wrap page-head">
        <div className="chips">{cats.map((c) => <button key={c} className={'chip' + (c === cat ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}</div>
        <label className="check"><input type="checkbox" checked={vegOnly} onChange={(e) => setVegOnly(e.target.checked)} /> 🟢 Veg only</label>
      </div>

      <div className="grid dishes">
        {items.map((d) => (
          <div key={d._id} className="card food">
            <div className="food-top" onClick={() => openDish(r, d)}>
              {d.image
                ? <img src={d.image} alt={d.name} style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 10, flexShrink: 0 }} />
                : <span className="emoji-lg">{d.emoji}</span>}
              <div><span className={'vegdot ' + (d.veg ? 'v' : 'nv')} /><b>{d.name}</b>
                <p className="muted small">{d.description}</p></div>
            </div>
            <div className="row between"><span><b>₹{d.price}</b> <span className="rating small">★ {d.rating}</span></span>
              <span className="row gap">
                <button className="icon" onClick={() => toggleWish({ type: 'dish', id: d._id, name: d.name, emoji: d.emoji })}>{isWished('dish', d._id) ? '❤️' : '🤍'}</button>
                <button className="btn sm" disabled={!r.isOpen} onClick={() => openDish(r, d)}>{r.isOpen ? 'Add +' : 'Closed'}</button></span></div>
          </div>
        ))}
      </div>

      <Reviews r={r} setR={setR} />
      {cartCount > 0 && <Link to="/checkout" className="float-cart">🛒 View cart ({cartCount})</Link>}
      {dish && <DishModal d={dish} r={r} ctx={ctx(r, dish)} onClose={() => setDish(null)} track={track} addToCart={addToCart} />}
    </div>
  );
}

function DishModal({ d, r, ctx, onClose, track, addToCart }) {
  const opts = d.options || [];
  const [sel, setSel] = useState(() => Object.fromEntries(opts.filter((o) => o.type === 'single' && o.choices?.length).map((o) => [o.group, o.choices[0].label])));
  const [multi, setMulti] = useState([]);
  const [qty, setQty] = useState(1);
  const extra = opts.reduce((s, o) => s + (o.type === 'single'
    ? o.choices?.find((c) => c.label === sel[o.group])?.price || 0
    : (o.choices || []).filter((c) => multi.includes(c.label)).reduce((a, c) => a + c.price, 0)), 0);
  const unit = d.price + extra;
  const touch = () => track('customize', ctx);
  const add = () => {
    const options = [...Object.values(sel), ...multi];
    track('add_to_cart', { ...ctx, qty, price: unit });
    onClose();
    addToCart({ restaurantId: r._id, restaurantName: r.name, dishId: d._id, name: d.name, emoji: d.emoji, veg: d.veg, cuisine: ctx.cuisine, price: unit, qty, options });
  };
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={onClose}>✕</button>
        <div className="row gap"><span className="emoji-lg">{d.emoji}</span><div><h2>{d.name}</h2><p className="muted small">{d.description}</p></div></div>
        {d.options.map((o) => (
          <div key={o.group} className="opt"><h4>{o.group} <small>{o.type === 'single' ? '(choose 1)' : '(optional)'}</small></h4>
            {o.choices.map((c) => (
              <label key={c.label} className="check">
                {o.type === 'single'
                  ? <input type="radio" name={o.group} checked={sel[o.group] === c.label} onChange={() => { setSel({ ...sel, [o.group]: c.label }); touch(); }} />
                  : <input type="checkbox" checked={multi.includes(c.label)} onChange={() => { setMulti(multi.includes(c.label) ? multi.filter((x) => x !== c.label) : [...multi, c.label]); touch(); }} />}
                {c.label} {c.price > 0 && <span className="muted">+₹{c.price}</span>}
              </label>
            ))}
          </div>
        ))}
        <div className="row between modal-foot">
          <div className="qty"><button onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span>{qty}</span><button onClick={() => setQty(qty + 1)}>+</button></div>
          <button className="btn" disabled={!r.isOpen} onClick={add}>Add to cart · ₹{unit * qty}</button>
        </div>
      </div>
    </div>
  );
}

function Reviews({ r, setR }) {
  const { user, openLoginModal, notify } = useApp();
  const [f, setF] = useState({ user: '', rating: 5, comment: '' });
  const submit = async (e) => {
    e.preventDefault();
    try {
      const reviews = await api(`/restaurants/${r._id}/reviews`, {
        method: 'POST',
        body: { ...f, user: f.user || user?.name || '' },
      });
      setR({ ...r, reviews });
      setF({ user: '', rating: 5, comment: '' });
      notify('Review posted ✅');
    } catch (er) { notify(er.message); }
  };
  return (
    <section>
      <h2>Reviews</h2>
      <div className="reviews">
        <div>{(r.reviews || []).map((v) => (
          <div key={v._id} className="card review"><div className="row between"><b>👤 {v.user}</b><span className="rating">{'★'.repeat(v.rating)}</span></div><p>{v.comment}</p></div>
        ))}</div>
        {user ? (
          <form className="card form" onSubmit={submit}>
            <h3>Write a review</h3>
            <input placeholder={user.name || 'Your name'} value={f.user} onChange={(e) => setF({ ...f, user: e.target.value })} />
            <select value={f.rating} onChange={(e) => setF({ ...f, rating: Number(e.target.value) })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}</select>
            <textarea rows="3" placeholder="Share your experience" value={f.comment} onChange={(e) => setF({ ...f, comment: e.target.value })} />
            <button className="btn">Submit</button>
          </form>
        ) : (
          <div className="card form">
            <h3>Write a review</h3>
            <p className="muted small">Sign in with Google to share your review.</p>
            <button type="button" className="btn sm" onClick={() => openLoginModal('Sign in with Google to post a review.')}>
              Sign in with Google
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
