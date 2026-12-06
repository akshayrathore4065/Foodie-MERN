const router = require('express').Router();

router.use('/auth', require('./authRoutes'));
router.use('/admin', require('./adminRoutes'));
router.use('/', require('./restaurantRoutes'));
router.use('/', require('./orderRoutes'));
router.use('/events', require('./eventRoutes'));
router.use('/blogs', require('./blogRoutes'));
router.use('/contact', require('./contactRoutes'));

module.exports = router;
