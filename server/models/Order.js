const { Schema, model } = require('mongoose');

const orderSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  restaurantId: String,
  restaurantName: String,
  items: [{ name: String, qty: Number, price: Number, options: [String] }],
  address: { name: String, phone: String, line: String, city: String, pincode: String },
  coupon: String,
  payment: String,
  subtotal: Number,
  discount: Number,
  deliveryFee: Number,
  tax: Number,
  total: Number,
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'],
    default: 'pending',
  },
}, { timestamps: true });

module.exports = model('Order', orderSchema);
