const router = require('express').Router();
const { submitContact } = require('../controllers/contactController');
const { generalLimiter } = require('../middleware/rateLimitMiddleware');

router.post('/', generalLimiter, submitContact);

module.exports = router;
