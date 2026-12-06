/* Frontend "AI" behaviour analysis: weighted scoring over tracked user events */
const W = { search: 1, cuisine_click: 2, view_restaurant: 2, view_dish: 2, customize: 3, add_to_cart: 5, checkout: 6, order: 8 };
const FLOW = ['search', 'view_restaurant', 'view_dish', 'customize', 'add_to_cart'];
const FLOW_LABEL = { search: 'Search Food', view_restaurant: 'View Restaurant', view_dish: 'View Dish', customize: 'Customize', add_to_cart: 'Add to Cart' };
const top = (obj, n = 5) => Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, n);

export function analyze(events, restaurants = []) {
  const cuisine = {}, category = {}, rest = {};
  const c = { search: 0, view_restaurant: 0, view_dish: 0, customize: 0, add_to_cart: 0, checkout: 0, order: 0, cuisine_click: 0 };
  const buys = [];
  events.forEach((e) => {
    const w = W[e.type] || 1;
    c[e.type] = (c[e.type] || 0) + 1;
    if (e.cuisine) cuisine[e.cuisine] = (cuisine[e.cuisine] || 0) + w;
    if (e.category && e.type !== 'search') category[e.category] = (category[e.category] || 0) + w;
    if (e.restaurantId && ['view_restaurant', 'view_dish', 'add_to_cart', 'order'].includes(e.type)) {
      const r = (rest[e.restaurantId] ||= { id: e.restaurantId, name: e.restaurantName, emoji: e.emoji, views: 0, score: 0 });
      if (e.type === 'view_restaurant') r.views++;
      r.score += w;
    }
    if (['add_to_cart', 'order'].includes(e.type)) buys.push(e);
  });

  /* purchase intent: recent behaviour weighted by funnel depth */
  const recent = events.slice(-40);
  const n = (t) => recent.filter((e) => e.type === t).length;
  let intent = Math.min(100, n('search') * 3 + n('view_restaurant') * 4 + n('view_dish') * 5 + n('customize') * 8 + n('add_to_cart') * 14 + n('checkout') * 12);
  const ordered = events.length && events[events.length - 1].type === 'order';
  const intentLabel = ordered ? 'Converted' : intent < 25 ? 'Low' : intent < 55 ? 'Medium' : intent < 80 ? 'High' : 'Very High';

  /* ordering pattern */
  const orders = events.filter((e) => e.type === 'order');
  const src = orders.length ? orders : events.filter((e) => e.type === 'add_to_cart');
  const slot = (h) => (h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 19 ? 'Snacks' : h < 23 ? 'Dinner' : 'Late night');
  const slots = {};
  src.forEach((e) => { const s = slot(new Date(e.ts).getHours()); slots[s] = (slots[s] || 0) + 1; });
  const avgPrice = src.length ? Math.round(src.reduce((s, e) => s + (e.total || e.price * (e.qty || 1) || 0), 0) / src.length) : 0;
  const vegCount = buys.filter((e) => e.veg).length;
  const pattern = {
    basis: orders.length ? 'orders' : 'cart additions',
    count: src.length, avgValue: avgPrice,
    peakSlot: top(slots, 1)[0]?.[0] || '—',
    vegShare: buys.length ? Math.round((vegCount / buys.length) * 100) : null,
  };

  /* recommendations */
  const rScore = (r) => r.cuisine.reduce((s, x) => s + (cuisine[x] || 0), 0) + (rest[r._id]?.score || 0) * 0.5 + r.rating;
  const recRestaurants = [...restaurants].sort((a, b) => rScore(b) - rScore(a)).slice(0, 4);
  const dishes = restaurants.flatMap((r) => r.menu.map((d) => ({
    ...d, restaurantId: r._id, restaurantName: r.name, cuisine: r.cuisine,
    score: (category[d.category] || 0) * 1.5 + r.cuisine.reduce((s, x) => s + (cuisine[x] || 0), 0) + d.rating,
  })));
  const recDishes = dishes.sort((a, b) => b.score - a.score).slice(0, 6);

  const reached = FLOW.map((t) => ({ step: FLOW_LABEL[t], count: c[t] }));
  return {
    total: events.length, counts: c, reached, intent, intentLabel, pattern,
    cuisines: top(cuisine), categories: top(category), restaurants: Object.values(rest).sort((a, b) => b.views - a.views || b.score - a.score).slice(0, 5),
    topCuisine: top(cuisine, 1)[0]?.[0], recRestaurants, recDishes,
  };
}

/* simulate a realistic browsing journey: Search → View Restaurant → View Dish → Customize → Add to Cart */
export function simulateJourney(restaurants, deep = true) {
  const out = []; let t = Date.now() - 60000;
  const tick = () => (t += 4000);
  const picks = [...restaurants].sort(() => Math.random() - 0.5).slice(0, 2 + Math.floor(Math.random() * 2));
  picks.forEach((r, i) => {
    const cu = r.cuisine[0];
    out.push({ type: 'search', query: cu, cuisine: cu, ts: tick(), simulated: true });
    out.push({ type: 'cuisine_click', cuisine: cu, ts: tick(), simulated: true });
    out.push({ type: 'view_restaurant', restaurantId: r._id, restaurantName: r.name, emoji: r.emoji, cuisine: cu, ts: tick(), simulated: true });
    const ds = [...r.menu].sort(() => Math.random() - 0.5).slice(0, 2);
    ds.forEach((d, j) => {
      const base = { restaurantId: r._id, restaurantName: r.name, emoji: r.emoji, cuisine: cu, dish: d.name, category: d.category, veg: d.veg, price: d.price, ts: 0, simulated: true };
      out.push({ ...base, type: 'view_dish', ts: tick() });
      if (deep && (i === 0 || j === 0)) {
        out.push({ ...base, type: 'customize', ts: tick() });
        out.push({ ...base, type: 'add_to_cart', qty: 1, ts: tick() });
      }
    });
  });
  return out;
}
