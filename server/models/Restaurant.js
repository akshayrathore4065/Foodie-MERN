const { Schema, model } = require('mongoose');

const choiceSchema = new Schema({ label: String, price: { type: Number, default: 0 } }, { _id: false });
const optionGroupSchema = new Schema({ group: String, type: { type: String, enum: ['single', 'multi'] }, choices: [choiceSchema] }, { _id: false });
const dishSchema = new Schema({
  name: String,
  category: String,
  description: String,
  price: Number,
  veg: Boolean,
  emoji: String,
  rating: Number,
  options: [optionGroupSchema],
  image: String,
  available: { type: Boolean, default: true },
});
const reviewSchema = new Schema({
  user: String,
  rating: Number,
  comment: String,
  createdAt: { type: Date, default: Date.now },
});

const restaurantSchema = new Schema({
  name: String,
  emoji: String,
  cuisine: [String],
  rating: Number,
  reviewsCount: Number,
  deliveryTime: Number,
  priceRange: Number,
  offer: String,
  distance: Number,
  isOpen: Boolean,
  address: String,
  description: String,
  image: String,
  menu: [dishSchema],
  reviews: [reviewSchema],
});

module.exports = model('Restaurant', restaurantSchema);
