const COUPONS = {
  WELCOME50: { label: '50% off up to ₹100', calc: (s) => Math.min(Math.round(s * 0.5), 100), min: 149 },
  SAVE20: { label: '20% off up to ₹150', calc: (s) => Math.min(Math.round(s * 0.2), 150), min: 299 },
  FLAT75: { label: 'Flat ₹75 off', calc: () => 75, min: 399 },
  FREEDEL: { label: 'Free delivery', calc: () => 0, min: 199, freeDelivery: true },
};

const STEPS = ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered'];
const ALL_STATUSES = [...STEPS, 'cancelled'];
const STEP_MS = 15000;

function validateCoupon(code, subtotal) {
  const c = COUPONS[String(code || '').toUpperCase()];
  if (!c) return { error: 'Invalid coupon code' };
  if (subtotal < c.min) return { error: `Add items worth ₹${c.min} to use this coupon` };
  return { label: c.label, discount: c.calc(subtotal), freeDelivery: !!c.freeDelivery };
}

function calculateOrderTotals(items, couponCode) {
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const c = COUPONS[String(couponCode || '').toUpperCase()];
  const valid = c && subtotal >= c.min;
  const discount = valid ? c.calc(subtotal) : 0;
  const deliveryFee = subtotal >= 499 || (valid && c.freeDelivery) ? 0 : 40;
  const tax = Math.round((subtotal - discount) * 0.05);
  return {
    coupon: valid ? couponCode.toUpperCase() : '',
    subtotal,
    discount,
    deliveryFee,
    tax,
    total: subtotal - discount + deliveryFee + tax,
  };
}

function withOrderStatus(orderDoc) {
  const doc = typeof orderDoc.toObject === 'function' ? orderDoc.toObject() : orderDoc;
  // Prefer the persisted admin-managed status; fall back to the legacy
  // time-based simulation for orders created before the status field existed.
  let status = ALL_STATUSES.includes(doc.status) ? doc.status : null;
  let idx;
  if (status) {
    idx = STEPS.indexOf(status);
  } else {
    idx = Math.min(STEPS.length - 1, Math.floor((Date.now() - doc.createdAt) / STEP_MS));
    status = STEPS[idx];
  }
  return {
    ...doc,
    status,
    statusIndex: idx < 0 ? -1 : idx,
    cancelled: status === 'cancelled',
    steps: STEPS,
  };
}

module.exports = { validateCoupon, calculateOrderTotals, withOrderStatus, ALL_STATUSES };
