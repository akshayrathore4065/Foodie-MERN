const { Schema, model } = require('mongoose');

const blogSchema = new Schema({
  slug: { type: String, unique: true },
  title: String,
  excerpt: String,
  emoji: String,
  category: String,
  author: String,
  date: String,
  content: [String],
});

module.exports = model('Blog', blogSchema);
