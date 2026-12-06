const router = require('express').Router();
const { checkCoupon, createOrder, getMyOrders, getOrderById } = require('../controllers/orderController');
const { requireAuth } = require('../middleware/authMiddleware');

router.post('/coupons/validate', checkCoupon);
router.post('/orders', requireAuth, createOrder);
router.get('/orders/my', requireAuth, getMyOrders);
router.get('/orders/:id', requireAuth, getOrderById);

module.exports = router;
