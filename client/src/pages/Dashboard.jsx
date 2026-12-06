import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useApp } from '../hooks/useApp';
import { analyze, simulateJourney } from '../utils/insights.js';

const Bars = ({ rows, unit = 'pts' }) => {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return rows.length ? rows.map(([k, v]) => (
    <div key={k} className="bar"><span>{k}</span><div><i style={{ width: `${(v / max) * 100}%` }} /></div><em>{v} {unit}</em></div>
  )) : <p className="muted">No data yet — browse some restaurants or simulate activity.</p>;
};

export default function Dashboard() {
  const { events, addEvents, clearEvents } = useApp();
  const [rests, setRests] = useState([]);
  useEffect(() => { api('/restaurants').then((d) => setRests(Array.isArray(d) ? d : [])).catch(() => {}); }, []);
  const a = useMemo(() => analyze(events, rests), [events, rests]);
  const tone = { Low: 'low', Medium: 'mid', High: 'high', 'Very High': 'vhigh', Converted: 'vhigh' }[a.intentLabel];

  return (
    <div className="container">
      <div className="row between wrap page-head">
        <div><h1>🤖 AI Customer Behavior Dashboard</h1>
          <p className="muted">Analysing {a.total} tracked actions: searches, restaurant views, cuisine clicks, dish selections and cart activity.</p></div>
        <div className="row gap wrap">
          <button className="btn" disabled={!rests.length} onClick={() => addEvents(simulateJourney(rests))}>▶ Simulate activity</button>
          <button className="btn ghost" onClick={clearEvents}>Reset</button>
        </div>
      </div>

      <div className="card pad">
        <h3>Behavior flow</h3>
        <div className="flow">
          {a.reached.map((s, i) => (
            <div key={s.step} className="flow-step"><div className={'node' + (s.count ? ' on' : '')}>{s.count}</div><span>{s.step}</span>{i < a.reached.length - 1 && <b>→</b>}</div>
          ))}
        </div>
      </div>

      <div className="grid dash">
        <div className="card pad">
          <h3>🎯 Purchase-intent indicator</h3>
          <div className="gauge"><div className={'gfill ' + tone} style={{ width: `${a.intentLabel === 'Converted' ? 100 : a.intent}%` }} /></div>
          <div className="row between"><b className={'tag ' + tone}>{a.intentLabel}</b><span className="muted">{a.intentLabel === 'Converted' ? 'Order placed' : `${a.intent}/100`}</span></div>
          <p className="muted small">Based on the last 40 actions, weighted by how far the user has moved down the funnel.</p>
        </div>
        <div className="card pad"><h3>🍴 Preferred cuisine analysis</h3><Bars rows={a.cuisines} />
          {a.topCuisine && <p className="insight">You lean towards <b>{a.topCuisine}</b> cuisine.</p>}</div>
        <div className="card pad"><h3>🏪 Frequently viewed restaurants</h3>
          {a.restaurants.length ? a.restaurants.map((r) => <div key={r.id} className="row between rline"><Link to={`/restaurants/${r.id}`}>{r.emoji} {r.name}</Link><span className="muted">{r.views} views</span></div>) : <p className="muted">No restaurant views yet.</p>}</div>
        <div className="card pad"><h3>⭐ Favorite food categories</h3><Bars rows={a.categories} /></div>
        <div className="card pad"><h3>📦 Ordering-pattern insights</h3>
          {a.pattern.count ? (
            <ul className="plain">
              <li>Based on <b>{a.pattern.count}</b> {a.pattern.basis}</li>
              <li>Average item value: <b>₹{a.pattern.avgValue}</b></li>
              <li>Peak ordering time: <b>{a.pattern.peakSlot}</b></li>
              <li>Veg preference: <b>{a.pattern.vegShare ?? '—'}%</b> of selections</li>
            </ul>) : <p className="muted">Add items to cart or place an order to see patterns.</p>}</div>
        <div className="card pad"><h3>📊 Action summary</h3>
          <Bars unit="" rows={[['Searches', a.counts.search], ['Cuisine clicks', a.counts.cuisine_click], ['Restaurant views', a.counts.view_restaurant], ['Dish views', a.counts.view_dish], ['Customizations', a.counts.customize], ['Add to cart', a.counts.add_to_cart], ['Orders', a.counts.order]]} /></div>
      </div>

      <section>
        <h2>✨ Personalized food recommendations</h2>
        <p className="muted">{a.total ? 'Ranked by your cuisine affinity, favourite categories and restaurant interest.' : 'Showing top-rated picks until we learn your taste.'}</p>
        <h3>Restaurants for you</h3>
        <div className="grid">{a.recRestaurants.map((r) => (
          <Link key={r._id} to={`/restaurants/${r._id}`} className="card dish-mini"><span className="emoji-lg">{r.emoji}</span><div><b>{r.name}</b><p className="muted">{r.cuisine.join(', ')}</p><span className="rating">★ {r.rating}</span></div></Link>))}</div>
        <h3>Dishes you may love</h3>
        <div className="grid dishes">{a.recDishes.map((d) => (
          <Link key={d._id} to={`/restaurants/${d.restaurantId}?dish=${d._id}`} className="card dish-mini"><span className="emoji-lg">{d.emoji}</span><div><b>{d.name}</b><p className="muted">{d.restaurantName}</p><span>₹{d.price}</span></div></Link>))}</div>
      </section>
    </div>
  );
}
