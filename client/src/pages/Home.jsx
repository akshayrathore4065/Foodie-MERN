import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useApp } from '../hooks/useApp';
import RestaurantCard from '../components/RestaurantCard.jsx';

const CATS = [['Pizza', '🍕'], ['Burger', '🍔'], ['Biryani', '🍛'], ['Chinese', '🥡'], ['South Indian', '🥞'], ['North Indian', '🍗'], ['Desserts', '🍰'], ['Healthy', '🥗'], ['Street Food', '🥟']];
const BANNERS = [
  ['🎉 50% OFF', 'On your first order — use WELCOME50', 'linear-gradient(135deg,#ff7a18,#ff3d54)'],
  ['🚚 Free Delivery', 'Use FREEDEL on orders of ₹199+', 'linear-gradient(135deg,#7f5af0,#2cb1ff)'],
  ['🍰 Flat ₹75 OFF', 'Sweet treats — use FLAT75 on ₹399+', 'linear-gradient(135deg,#ff6ab5,#ffb347)'],
];

export default function Home() {
  const [rests, setRests] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const { track, city } = useApp();
  const nav = useNavigate();

  useEffect(() => {
    api('/restaurants?sort=rating').then((d) => setRests(Array.isArray(d) ? d : [])).catch((e) => setErr(e.message));
    api('/dishes/popular').then((d) => setDishes(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const search = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    track('search', { query: q.trim() });
    nav(`/restaurants?search=${encodeURIComponent(q.trim())}`);
  };
  const catClick = (c) => { track('cuisine_click', { cuisine: c }); nav(`/restaurants?cuisine=${encodeURIComponent(c)}`); };

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Hungry? Get your favourite food delivered in {city}</h1>
          <p>Order from the best restaurants near you.</p>
          <form className="hero-search" onSubmit={search}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for pizza, biryani, dosa…" />
            <button className="btn">Search</button>
          </form>
        </div>
      </section>

      <div className="container">
        {err && <div className="alert">⚠️ {err}. Is the backend running on port 5000?</div>}

        <section className="banners">
          {BANNERS.map(([t, s, bg]) => <div key={t} className="banner" style={{ background: bg }}><h3>{t}</h3><p>{s}</p></div>)}
        </section>

        <section>
          <h2>What’s on your mind?</h2>
          <div className="cats">
            {CATS.map(([c, e]) => <button key={c} className="cat" onClick={() => catClick(c)}><span>{e}</span>{c}</button>)}
          </div>
        </section>

        <section>
          <div className="row between"><h2>Popular restaurants</h2><Link to="/restaurants" className="link">See all →</Link></div>
          <div className="grid">{rests.slice(0, 4).map((r) => <RestaurantCard key={r._id} r={r} />)}</div>
        </section>

        <section>
          <h2>Recommended dishes</h2>
          <div className="grid dishes">
            {dishes.map(({ restaurantId, restaurantName, dish }) => (
              <Link key={dish._id} to={`/restaurants/${restaurantId}?dish=${dish._id}`} className="card dish-mini">
                <span className="emoji-lg">{dish.emoji}</span>
                <div><b>{dish.name}</b><p className="muted">{restaurantName}</p>
                  <div className="row between"><span>₹{dish.price}</span><span className="rating">★ {dish.rating}</span></div></div>
              </Link>
            ))}
          </div>
        </section>

        <section className="cta">
          <div><h2>🤖 Your taste, analysed</h2><p>See personalised picks based on what you search, view and order.</p></div>
          <Link to="/ai-dashboard" className="btn">Open AI Insights</Link>
        </section>
      </div>
    </>
  );
}
