const { Order, Restaurant } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { validateCoupon, calculateOrderTotals, withOrderStatus } = require('../services/couponService');
const { sendOrderConfirmationEmail } = require('../services/emailService');

// Resolve the authoritative price for a cart line from the restaurant's
// stored menu. Client-supplied prices are never trusted.
function priceCartItem(restaurant, item) {
  const menu = restaurant.menu || [];
  const dish = (item.dishId && menu.find((m) => m._id?.toString() === String(item.dishId)))
    || menu.find((m) => m.name && item.name && m.name.toLowerCase() === String(item.name).toLowerCase());
  if (!dish) return { error: `"${item.name}" is not on the menu` };
  if (dish.available === false) return { error: `"${dish.name}" is currently unavailable` };

  // Sum prices of any selected option labels that exist on this dish.
  const wanted = new Set((item.options || []).map((o) => String(o).toLowerCase()));
  let extra = 0;
  for (const group of dish.options || []) {
    for (const choice of group.choices || []) {
      if (wanted.has(String(choice.label).toLowerCase())) extra += choice.price || 0;
    }
  }
  const qty = Math.max(1, Math.min(50, parseInt(item.qty, 10) || 1));
  return {
    name: dish.name,
    qty,
    price: dish.price + extra,
    options: item.options || [],
  };
}

const checkCoupon = asyncHandler(async (req, res) => {
  const subtotal = Number(req.body.subtotal) || 0;
  const result = validateCoupon(req.body.code, subtotal);
  if (result.error) return res.status(400).json({ message: result.error });
  res.json(result);
});

const createOrder = asyncHandler(async (req, res) => {
  const { restaurantId, restaurantName, items, address, coupon, payment } = req.body;
  if (!items?.length) return res.status(400).json({ message: 'Cart is empty' });
  if (!address?.name || !address?.line || !address?.phone) {
    return res.status(400).json({ message: 'Delivery address incomplete' });
  }
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) return res.status(400).json({ message: 'Restaurant not found' });
  if (restaurant.isOpen === false) {
    return res.status(400).json({ message: `${restaurant.name} is currently closed` });
  }

  const priced = [];
  for (const item of items) {
    const p = priceCartItem(restaurant, item);
    if (p.error) return res.status(400).json({ message: p.error });
    priced.push(p);
  }

  const totals = calculateOrderTotals(priced, coupon);
  const order = await Order.create({
    userId: req.user._id,
    restaurantId,
    restaurantName: restaurant.name,
    items: priced,
    address,
    payment,
    ...totals,
  });
  sendOrderConfirmationEmail({
    to: req.user.email,
    name: req.user.name,
    order,
  }).catch((e) => console.error('Order email error:', e.message));
  res.status(201).json(withOrderStatus(order));
});

const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(20);
  res.json(orders.map(withOrderStatus));
});

const getOrderById = asyncHandler(async (req, res) => {
  const o = await Order.findById(req.params.id);
  if (!o) return res.status(404).json({ message: 'Order not found' });
  if (!o.userId || o.userId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: 'Access denied' });
  }
  res.json(withOrderStatus(o));
});

module.exports = { checkCoupon, createOrder, getMyOrders, getOrderById };
