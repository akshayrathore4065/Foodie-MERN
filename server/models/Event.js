const { Schema, model } = require('mongoose');

const eventSchema = new Schema({
  sessionId: String,
  type: String,
  data: Object,
}, { timestamps: true });

module.exports = model('Event', eventSchema);
