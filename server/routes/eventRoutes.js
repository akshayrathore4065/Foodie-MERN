const router = require('express').Router();
const { createEvent, getEventsBySession } = require('../controllers/eventController');
const { generalLimiter } = require('../middleware/rateLimitMiddleware');

router.post('/', generalLimiter, createEvent);
router.get('/:sessionId', getEventsBySession);

module.exports = router;
