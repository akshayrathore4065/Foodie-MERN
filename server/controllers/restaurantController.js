const { Restaurant } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex } = require('../utils/regex');

const getRestaurants = asyncHandler(async (req, res) => {
  const { search, cuisine, minRating, maxDistance, open, price, sort } = req.query;
  const q = {};
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    q.$or = [{ name: rx }, { cuisine: rx }, { 'menu.name': rx }];
  }
  if (cuisine) q.cuisine = cuisine;
  if (minRating) q.rating = { $gte: Number(minRating) };
  if (maxDistance) q.distance = { $lte: Number(maxDistance) };
  if (open === 'true') q.isOpen = true;
  if (price) q.priceRange = Number(price);
  const sorts = { rating: { rating: -1 }, time: { deliveryTime: 1 }, distance: { distance: 1 }, popular: { reviewsCount: -1 } };
  res.json(await Restaurant.find(q).sort(sorts[sort] || sorts.popular).select('-reviews'));
});

const getRestaurantById = asyncHandler(async (req, res) => {
  const r = await Restaurant.findById(req.params.id);
  if (!r) return res.status(404).json({ message: 'Restaurant not found' });
  res.json(r);
});

const addReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const r = await Restaurant.findById(req.params.id);
  if (!r) return res.status(404).json({ message: 'Restaurant not found' });
  const score = Math.round(Number(rating));
  if (!comment || !Number.isInteger(score) || score < 1 || score > 5) {
    return res.status(400).json({ message: 'Rating (1-5) and comment required' });
  }
  r.reviews.unshift({ user: req.user?.name || 'Foodie user', rating: score, comment: String(comment).slice(0, 1000) });
  await r.save();
  res.json(r.reviews);
});

const getPopularDishes = asyncHandler(async (req, res) => {
  const rows = await Restaurant.aggregate([
    { $unwind: '$menu' },
    { $sort: { 'menu.rating': -1 } },
    { $limit: 8 },
    { $project: { restaurantId: '$_id', restaurantName: '$name', cuisine: 1, dish: '$menu' } },
  ]);
  res.json(rows);
});

module.exports = { getRestaurants, getRestaurantById, addReview, getPopularDishes };
