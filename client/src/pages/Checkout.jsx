import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useApp } from '../hooks/useApp';
import GoogleAuthButton from '../components/GoogleAuthButton.jsx';

const LABELS = { pending: 'Order placed', confirmed: 'Restaurant confirmed', preparing: 'Preparing your food', out_for_delivery: 'Out for delivery', delivered: 'Delivered' };
const ICONS = ['📝', '✅', '👨‍🍳', '🛵', '🏠'];
const DEFAULT_ADDR = { name: '', phone: '', line: '', city: 'Bengaluru', pincode: '' };
const loadAddr = () => {
  try { return { ...DEFAULT_ADDR, ...(JSON.parse(localStorage.getItem('fd_addr') || 'null') || {}) }; }
  catch { return DEFAULT_ADDR; }
};

export default function Checkout() {
  const [sp] = useSearchParams();
  const orderId = sp.get('order');
  return orderId ? <Tracking id={orderId} /> : <CartFlow />;
}

function CartFlow() {
  const { user, openLoginModal, cart, changeQty, clearCart, track, notify } = useApp();
  const nav = useNavigate();
  const [step, setStep] = useState(1);
  const [addr, setAddr] = useState(loadAddr);
  const [code, setCode] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [pay, setPay] = useState('upi');
  const [card, setCard] = useState({ num: '', exp: '', cvv: '' });
  const [upi, setUpi] = useState('');
  const [busy, setBusy] = useState(false);

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = coupon ? Math.min(coupon.discount, subtotal) : 0;
  const delivery = subtotal === 0 || subtotal >= 499 || coupon?.freeDelivery ? 0 : 40;
  const tax = Math.round((subtotal - discount) * 0.05);
  const total = subtotal - discount + delivery + tax;

  useEffect(() => { if (coupon) setCoupon(null); /* subtotal changed → revalidate */ // eslint-disable-next-line
  }, [subtotal]);

  if (!cart.length) return <div className="container empty"><div className="emoji-xl">🛒</div><h2>Your cart is empty</h2><Link className="btn" to="/restaurants">Browse restaurants</Link></div>;

  const apply = async () => {
    try { const c = await api('/coupons/validate', { method: 'POST', body: { code, subtotal } }); setCoupon({ ...c, code: code.toUpperCase() }); notify(`Coupon applied: ${c.label}`); }
    catch (e) { setCoupon(null); notify(e.message); }
  };
  const toPay = () => {
    if (!addr.name || !addr.phone || !addr.line || !addr.pincode) return notify('Please fill all address fields');
    if (!/^\d{10}$/.test(addr.phone)) return notify('Enter a valid 10-digit phone');
    localStorage.setItem('fd_addr', JSON.stringify(addr));
    track('checkout', { restaurantId: cart[0].restaurantId, restaurantName: cart[0].restaurantName });
    if (!user) {
      openLoginModal('Sign in with Google to complete your payment and place your order.', () => setStep(3));
      return;
    }
    setStep(3);
  };
  const place = async () => {
    if (pay === 'card' && (card.num.replace(/\s/g, '').length < 16 || !card.exp || card.cvv.length < 3)) return notify('Enter valid card details');
    if (pay === 'upi' && !/.+@.+/.test(upi)) return notify('Enter a valid UPI ID (e.g. name@upi)');
    setBusy(true);
    try {
      const order = await api('/orders', { method: 'POST', body: {
        restaurantId: cart[0].restaurantId, restaurantName: cart[0].restaurantName, address: addr, coupon: coupon?.code, payment: pay,
        items: cart.map((i) => ({ dishId: i.dishId, name: i.name, qty: i.qty, price: i.price, options: i.options })) } });
      cart.forEach((i) => track('order', { restaurantId: i.restaurantId, restaurantName: i.restaurantName, emoji: i.emoji, dish: i.name, veg: i.veg, qty: i.qty, price: i.price, total: order.total, cuisine: i.cuisine, category: undefined }));
      clearCart(); nav('/checkout?order=' + order._id);
    } catch (e) { notify(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="container">
      <h1>Checkout</h1>
      <div className="stepper">{['Cart', 'Address', 'Payment'].map((s, i) => <span key={s} className={step > i ? 'on' : ''}>{i + 1}. {s}</span>)}</div>
      <div className="checkout">
        <div>
          {step === 1 && <div className="card pad">
            <h3>{cart[0].restaurantName}</h3>
            {cart.map((i) => (
              <div key={i.key} className="cart-row">
                <span className="emoji-lg">{i.emoji}</span>
                <div className="grow"><b>{i.name}</b><p className="muted small">{i.options.join(', ')}</p></div>
                <div className="qty"><button onClick={() => changeQty(i.key, -1)}>−</button><span>{i.qty}</span><button onClick={() => changeQty(i.key, 1)}>+</button></div>
                <b className="amt">₹{i.price * i.qty}</b>
              </div>))}
            <div className="row gap coupon"><input placeholder="Coupon code (WELCOME50, SAVE20, FLAT75, FREEDEL)" value={code} onChange={(e) => setCode(e.target.value)} /><button className="btn ghost" onClick={apply}>Apply</button></div>
            {coupon && <p className="ok">✅ {coupon.label} applied</p>}
            <button className="btn full" onClick={() => setStep(2)}>Continue to address</button>
          </div>}
          {step === 2 && <div className="card pad form">
            <h3>Delivery address</h3>
            <input placeholder="Full name" value={addr.name} onChange={(e) => setAddr({ ...addr, name: e.target.value })} />
            <input placeholder="Phone (10 digits)" value={addr.phone} onChange={(e) => setAddr({ ...addr, phone: e.target.value })} />
            <textarea rows="2" placeholder="House no, street, area" value={addr.line} onChange={(e) => setAddr({ ...addr, line: e.target.value })} />
            <div className="row gap"><input placeholder="City" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} /><input placeholder="Pincode" value={addr.pincode} onChange={(e) => setAddr({ ...addr, pincode: e.target.value })} /></div>
            <div className="row gap"><button className="btn ghost" onClick={() => setStep(1)}>Back</button><button className="btn grow" onClick={toPay}>Continue to payment</button></div>
          </div>}
          {step === 3 && <div className="card pad form">
            <h3>Payment method</h3>
            {!user && (
              <div className="auth-box">
                <p><b>Sign in required to place your order</b></p>
                <p className="muted small">Sign in with your email or Google account to link this order and receive confirmation emails.</p>
                <div className="row gap wrap">
                  <button type="button" className="btn sm" onClick={() => openLoginModal('Sign in to place your order.')}>Sign in / Create account</button>
                  <GoogleAuthButton compact />
                </div>
              </div>
            )}
            {[['upi', '📱 UPI'], ['card', '💳 Credit / Debit card'], ['cod', '💵 Cash on delivery']].map(([k, l]) => <label key={k} className="check pay"><input type="radio" checked={pay === k} onChange={() => setPay(k)} />{l}</label>)}
            {pay === 'upi' && <input placeholder="yourname@upi" value={upi} onChange={(e) => setUpi(e.target.value)} />}
            {pay === 'card' && <>
              <input placeholder="Card number" maxLength="19" value={card.num} onChange={(e) => setCard({ ...card, num: e.target.value })} />
              <div className="row gap"><input placeholder="MM/YY" maxLength="5" value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value })} /><input placeholder="CVV" maxLength="4" type="password" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value })} /></div></>}
            <p className="muted small">Demo only — no real payment is processed.</p>
            <div className="row gap"><button className="btn ghost" onClick={() => setStep(2)}>Back</button><button className="btn grow" disabled={busy || !user} onClick={place}>{busy ? 'Placing…' : `Pay ₹${total} & place order`}</button></div>
          </div>}
        </div>
        <aside className="card pad summary">
          <h3>Bill details</h3>
          <div className="row between"><span>Item total</span><span>₹{subtotal}</span></div>
          {discount > 0 && <div className="row between ok"><span>Coupon discount</span><span>−₹{discount}</span></div>}
          <div className="row between"><span>Delivery fee</span><span>{delivery ? `₹${delivery}` : 'FREE'}</span></div>
          <div className="row between"><span>Taxes (5%)</span><span>₹{tax}</span></div>
          <hr /><div className="row between total"><b>To pay</b><b>₹{total}</b></div>
        </aside>
      </div>
    </div>
  );
}

function Tracking({ id }) {
  const [o, setO] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    let stop = false;
    const tick = () => api('/orders/' + id).then((d) => { if (!stop) setO(d); }).catch((e) => setErr(e.message));
    tick(); const t = setInterval(tick, 3000);
    return () => { stop = true; clearInterval(t); };
  }, [id]);
  if (err) return <div className="container empty">{err}</div>;
  if (!o) return <div className="container empty">Loading order…</div>;
  return (
    <div className="container narrow">
      <div className="card pad center">
        <div className="emoji-xl">{o.cancelled ? '❌' : o.statusIndex === 4 ? '🎉' : '✅'}</div>
        <h1>{o.cancelled ? 'Order cancelled' : o.statusIndex === 4 ? 'Order delivered!' : 'Order confirmed!'}</h1>
        <p className="muted">Order #{o._id.slice(-6).toUpperCase()} from {o.restaurantName}</p>
      </div>
      {!o.cancelled && (
      <div className="card pad">
        <h3>Live order status</h3>
        <div className="track">
          {o.steps.map((s, i) => (
            <div key={s} className={'tstep' + (i <= o.statusIndex ? ' done' : '') + (i === o.statusIndex ? ' now' : '')}>
              <span className="dot">{ICONS[i]}</span><div><b>{LABELS[s]}</b>{i === o.statusIndex && i < 4 && <p className="muted small">In progress…</p>}</div>
            </div>))}
        </div>
        <p className="muted small">Order status is updated by the restaurant in real time.</p>
      </div>
      )}
      <div className="card pad">
        <h3>Order summary</h3>
        {(o.items || []).map((i, k) => <div key={k} className="row between"><span>{i.qty} × {i.name} <small className="muted">{(i.options || []).join(', ')}</small></span><span>₹{i.price * i.qty}</span></div>)}
        <hr />
        <div className="row between"><span>Discount {o.coupon && `(${o.coupon})`}</span><span>−₹{o.discount || 0}</span></div>
        <div className="row between"><span>Delivery + taxes</span><span>₹{(o.deliveryFee || 0) + (o.tax || 0)}</span></div>
        <div className="row between total"><b>Total ({(o.payment || 'N/A').toUpperCase()})</b><b>₹{o.total}</b></div>
        {o.address && <p className="muted small">📍 {o.address.name}, {o.address.line}, {o.address.city} {o.address.pincode}</p>}
      </div>
      <Link to="/restaurants" className="btn">Order more</Link>
    </div>
  );
}
