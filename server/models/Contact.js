const { Schema, model } = require('mongoose');

const contactSchema = new Schema({
  name: String,
  email: String,
  subject: String,
  message: String,
}, { timestamps: true });

module.exports = model('Contact', contactSchema);
