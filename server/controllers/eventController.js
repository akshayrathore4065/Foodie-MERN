const { Event } = require('../models');
const asyncHandler = require('../utils/asyncHandler');

const createEvent = asyncHandler(async (req, res) => {
  await Event.create(req.body);
  res.status(201).json({ ok: true });
});

const getEventsBySession = asyncHandler(async (req, res) => {
  res.json(await Event.find({ sessionId: req.params.sessionId }).sort({ createdAt: 1 }).limit(500));
});

module.exports = { createEvent, getEventsBySession };
