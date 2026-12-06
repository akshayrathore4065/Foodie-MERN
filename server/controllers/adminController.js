const { Restaurant, Order, User } = require('../models');
const mongoose = require('mongoose');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex } = require('../utils/regex');
const { ALL_STATUSES } = require('../services/couponService');

const toNum = (v, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};
const toBool = (v) => v === true || v === 'true' || v === 'on' || v === 1;

function sanitizeRestaurant(body) {
  const out = {};
  const str = (k, max = 500) => {
    if (body[k] !== undefined) out[k] = String(body[k] ?? '').trim().slice(0, max);
  };
  str('name', 120); str('emoji', 16); str('offer', 200); str('address', 300);
  str('description', 2000); str('image', 500);
  if (body.cuisine !== undefined) {
    out.cuisine = (Array.isArray(body.cuisine) ? body.cuisine : String(body.cuisine).split(','))
      .map((c) => String(c).trim()).filter(Boolean).slice(0, 12);
  }
  for (const k of ['rating', 'reviewsCount', 'deliveryTime', 'priceRange', 'distance']) {
    if (body[k] !== undefined && body[k] !== '') out[k] = toNum(body[k]);
  }
  if (body.isOpen !== undefined) out.isOpen = toBool(body.isOpen);
  return out;
}

function sanitizeDish(body) {
  const out = {};
  const str = (k, max = 300) => {
    if (body[k] !== undefined) out[k] = String(body[k] ?? '').trim().slice(0, max);
  };
  str('name', 120); str('category', 60); str('description', 500); str('emoji', 16); str('image', 500);
  if (body.price !== undefined && body.price !== '') out.price = toNum(body.price);
  if (body.veg !== undefined) out.veg = toBool(body.veg);
  if (body.rating !== undefined && body.rating !== '') out.rating = toNum(body.rating);
  if (body.available !== undefined) out.available = toBool(body.available);
  return out;
}

/* ---------- Dashboard stats ---------- */

const getStats = asyncHandler(async (req, res) => {
  const [users, restaurants, ordersAgg, orderCount, revenueAgg, pendingOrders, recentOrders, recentUsers, byStatus, byDay] =
    await Promise.all([
      User.countDocuments(),
      Restaurant.countDocuments(),
      Restaurant.aggregate([{ $project: { n: { $size: { $ifNull: ['$menu', []] } } } }, { $group: { _id: null, total: { $sum: '$n' } } }]),
      Order.countDocuments(),
      Order.aggregate([{ $group: { _id: null, total: { $sum: '$total' } } }]),
      Order.countDocuments({ status: 'pending' }),
      Order.find().sort({ createdAt: -1 }).limit(6).populate('userId', 'name email'),
      User.find().sort({ createdAt: -1 }).limit(6).select('name email role createdAt'),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { createdAt: { $gte: new Date(Date.now() - 7 * 86400000) } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

  res.json({
    totalUsers: users,
    totalRestaurants: restaurants,
    totalFoodItems: ordersAgg[0]?.total || 0,
    totalOrders: orderCount,
    totalRevenue: revenueAgg[0]?.total || 0,
    pendingOrders,
    ordersByStatus: byStatus,
    revenueLast7Days: byDay,
    recentOrders,
    recentUsers,
  });
});

/* ---------- Restaurants ---------- */

const getAllRestaurants = asyncHandler(async (req, res) => {
  res.json(await Restaurant.find().sort({ createdAt: -1, name: 1 }));
});

const createRestaurant = asyncHandler(async (req, res) => {
  const data = sanitizeRestaurant(req.body);
  if (!data.name) return res.status(400).json({ message: 'Restaurant name is required' });
  if (req.file) data.image = `/uploads/${req.file.filename}`;
  const r = await Restaurant.create({ ...data, menu: [], reviews: [], rating: data.rating ?? 0, reviewsCount: data.reviewsCount ?? 0 });
  res.status(201).json(r);
});

const updateRestaurant = asyncHandler(async (req, res) => {
  const r = await Restaurant.findById(req.params.id);
  if (!r) return res.status(404).json({ message: 'Restaurant not found' });
  const data = sanitizeRestaurant(req.body);
  if (req.file) data.image = `/uploads/${req.file.filename}`;
  if (data.name !== undefined && !data.name) return res.status(400).json({ message: 'Name cannot be empty' });
  Object.assign(r, data);
  await r.save();
  res.json(r);
});

const deleteRestaurant = asyncHandler(async (req, res) => {
  const r = await Restaurant.findByIdAndDelete(req.params.id);
  if (!r) return res.status(404).json({ message: 'Restaurant not found' });
  res.json({ message: 'Restaurant deleted' });
});

/* ---------- Menu items (embedded in restaurant.menu) ---------- */

const getMenuItems = asyncHandler(async (req, res) => {
  const { restaurantId, q } = req.query;
  const match = {};
  if (restaurantId && mongoose.Types.ObjectId.isValid(restaurantId)) match._id = new mongoose.Types.ObjectId(restaurantId);
  const items = await Restaurant.aggregate([
    { $match: match },
    { $unwind: '$menu' },
    ...(q ? [{ $match: { $or: [{ 'menu.name': new RegExp(escapeRegex(q), 'i') }, { 'menu.category': new RegExp(escapeRegex(q), 'i') }] } }] : []),
    { $project: { _id: 0, itemId: '$menu._id', restaurantId: '$_id', restaurantName: '$name', restaurantEmoji: '$emoji', name: '$menu.name', category: '$menu.category', description: '$menu.description', price: '$menu.price', veg: '$menu.veg', emoji: '$menu.emoji', image: '$menu.image', rating: '$menu.rating', available: { $ifNull: ['$menu.available', true] } } },
    { $sort: { restaurantName: 1, name: 1 } },
  ]);
  res.json(items);
});

const addMenuItem = asyncHandler(async (req, res) => {
  const r = await Restaurant.findById(req.params.id);
  if (!r) return res.status(404).json({ message: 'Restaurant not found' });
  const data = sanitizeDish(req.body);
  if (!data.name || data.price === undefined) {
    return res.status(400).json({ message: 'Dish name and price are required' });
  }
  if (req.file) data.image = `/uploads/${req.file.filename}`;
  r.menu.push({ ...data, rating: data.rating ?? 4.0, options: [] });
  await r.save();
  res.status(201).json(r.menu[r.menu.length - 1]);
});

const updateMenuItem = asyncHandler(async (req, res) => {
  const r = await Restaurant.findById(req.params.id);
  if (!r) return res.status(404).json({ message: 'Restaurant not found' });
  const dish = r.menu.id(req.params.itemId);
  if (!dish) return res.status(404).json({ message: 'Food item not found' });
  const data = sanitizeDish(req.body);
  if (data.name !== undefined && !data.name) return res.status(400).json({ message: 'Name cannot be empty' });
  if (req.file) data.image = `/uploads/${req.file.filename}`;
  Object.assign(dish, data);
  await r.save();
  res.json(dish);
});

const deleteMenuItem = asyncHandler(async (req, res) => {
  const r = await Restaurant.findById(req.params.id);
  if (!r) return res.status(404).json({ message: 'Restaurant not found' });
  const dish = r.menu.id(req.params.itemId);
  if (!dish) return res.status(404).json({ message: 'Food item not found' });
  dish.deleteOne();
  await r.save();
  res.json({ message: 'Food item deleted' });
});

/* ---------- Orders ---------- */

const getAllOrders = asyncHandler(async (req, res) => {
  const { status, q, page = 1 } = req.query;
  const filter = {};
  if (status && ALL_STATUSES.includes(status)) filter.status = status;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ restaurantName: rx }, { 'address.name': rx }, { 'address.phone': rx }, { 'items.name': rx }];
  }
  const limit = 15;
  const skip = (Math.max(1, toNum(page, 1)) - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('userId', 'name email'),
    Order.countDocuments(filter),
  ]);
  res.json({ orders, total, page: toNum(page, 1), pages: Math.max(1, Math.ceil(total / limit)) });
});

const getOrder = asyncHandler(async (req, res) => {
  const o = await Order.findById(req.params.id).populate('userId', 'name email');
  if (!o) return res.status(404).json({ message: 'Order not found' });
  res.json(o);
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!ALL_STATUSES.includes(status)) {
    return res.status(400).json({ message: `Status must be one of: ${ALL_STATUSES.join(', ')}` });
  }
  const o = await Order.findById(req.params.id);
  if (!o) return res.status(404).json({ message: 'Order not found' });
  o.status = status;
  await o.save();
  res.json(o);
});

/* ---------- Users ---------- */

const getAllUsers = asyncHandler(async (req, res) => {
  const { q, page = 1 } = req.query;
  const filter = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const limit = 15;
  const skip = (Math.max(1, toNum(page, 1)) - 1) * limit;
  const pipeline = [
    { $match: filter },
    { $sort: { createdAt: -1 } },
    { $skip: skip },
    { $limit: limit },
    { $lookup: { from: 'orders', localField: '_id', foreignField: 'userId', as: 'orderDocs' } },
    { $addFields: { orderCount: { $size: '$orderDocs' } } },
    { $project: { password: 0, resetPasswordToken: 0, resetPasswordExpires: 0, orderDocs: 0, __v: 0 } },
  ];
  const [users, total] = await Promise.all([
    User.aggregate(pipeline),
    User.countDocuments(filter),
  ]);
  res.json({ users, total, page: toNum(page, 1), pages: Math.max(1, Math.ceil(total / limit)) });
});

const getUser = asyncHandler(async (req, res) => {
  const u = await User.findById(req.params.id).select('name email role authProvider picture createdAt lastLoginAt');
  if (!u) return res.status(404).json({ message: 'User not found' });
  const orders = await Order.find({ userId: u._id }).sort({ createdAt: -1 }).limit(20);
  res.json({ user: u, orders });
});

module.exports = {
  getStats,
  getAllRestaurants, createRestaurant, updateRestaurant, deleteRestaurant,
  getMenuItems, addMenuItem, updateMenuItem, deleteMenuItem,
  getAllOrders, getOrder, updateOrderStatus,
  getAllUsers, getUser,
};
