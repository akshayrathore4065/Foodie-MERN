const { Contact } = require('../models');
const asyncHandler = require('../utils/asyncHandler');

const submitContact = asyncHandler(async (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ message: 'Name, email and message are required' });
  }
  await Contact.create(req.body);
  res.status(201).json({ message: 'Thanks! We will get back to you soon.' });
});

module.exports = { submitContact };
