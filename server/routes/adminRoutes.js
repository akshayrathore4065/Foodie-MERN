const router = require('express').Router();
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const { uploadImage } = require('../utils/upload');
const {
  getStats,
  getAllRestaurants, createRestaurant, updateRestaurant, deleteRestaurant,
  getMenuItems, addMenuItem, updateMenuItem, deleteMenuItem,
  getAllOrders, getOrder, updateOrderStatus,
  getAllUsers, getUser,
} = require('../controllers/adminController');

router.use(requireAuth, requireAdmin);

router.get('/stats', getStats);

router.get('/restaurants', getAllRestaurants);
router.post('/restaurants', uploadImage, createRestaurant);
router.put('/restaurants/:id', uploadImage, updateRestaurant);
router.delete('/restaurants/:id', deleteRestaurant);

router.get('/menu', getMenuItems);
router.post('/restaurants/:id/menu', uploadImage, addMenuItem);
router.put('/restaurants/:id/menu/:itemId', uploadImage, updateMenuItem);
router.delete('/restaurants/:id/menu/:itemId', deleteMenuItem);

router.get('/orders', getAllOrders);
router.get('/orders/:id', getOrder);
router.patch('/orders/:id/status', updateOrderStatus);

router.get('/users', getAllUsers);
router.get('/users/:id', getUser);

module.exports = router;
