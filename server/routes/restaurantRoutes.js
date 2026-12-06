const router = require('express').Router();
const { getRestaurants, getRestaurantById, addReview, getPopularDishes } = require('../controllers/restaurantController');
const { requireAuth } = require('../middleware/authMiddleware');
const { generalLimiter } = require('../middleware/rateLimitMiddleware');

router.get('/restaurants', getRestaurants);
router.get('/restaurants/:id', getRestaurantById);
router.post('/restaurants/:id/reviews', generalLimiter, requireAuth, addReview);
router.get('/dishes/popular', getPopularDishes);

module.exports = router;
