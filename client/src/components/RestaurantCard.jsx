import { Link } from 'react-router-dom';
import { useApp } from '../hooks/useApp';

export default function RestaurantCard({ r }) {
  const { isWished, toggleWish } = useApp();
  const wished = isWished('restaurant', r._id);
  return (
    <div className={'card rcard' + (r.isOpen ? '' : ' closed')}>
      <div className="rimg">
        {r.image
          ? <img src={r.image} alt={r.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <span className="emoji-xl">{r.emoji}</span>}
        {r.offer && <span className="offer">🏷️ {r.offer}</span>}
        {!r.isOpen && <span className="closed-tag">Closed now</span>}
        <button className="heart" onClick={() => toggleWish({ type: 'restaurant', id: r._id, name: r.name, emoji: r.emoji })}>{wished ? '❤️' : '🤍'}</button>
      </div>
      <Link to={`/restaurants/${r._id}`} className="rbody">
        <div className="row between"><h3>{r.name}</h3><span className="rating">★ {r.rating}</span></div>
        <p className="muted">{r.cuisine.join(' • ')}</p>
        <div className="row meta"><span>⏱ {r.deliveryTime} min</span><span>📍 {r.distance} km</span><span>{'₹'.repeat(r.priceRange)}</span></div>
      </Link>
    </div>
  );
}
