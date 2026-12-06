require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { Restaurant, Blog } = require('../models');

const D = {
  Pizza: [['Margherita Pizza', 'Pizzas', 249, true, '🍕'], ['Pepperoni Pizza', 'Pizzas', 349, false, '🍕'], ['Farmhouse Pizza', 'Pizzas', 329, true, '🍕'], ['Garlic Bread', 'Sides', 129, true, '🥖'], ['Choco Lava Cake', 'Desserts', 99, true, '🍰'], ['Coke 500ml', 'Beverages', 60, true, '🥤']],
  Burger: [['Classic Veg Burger', 'Burgers', 149, true, '🍔'], ['Chicken Zinger Burger', 'Burgers', 199, false, '🍔'], ['Cheesy Fries', 'Sides', 119, true, '🍟'], ['Peri Peri Wings', 'Sides', 189, false, '🍗'], ['Chocolate Shake', 'Beverages', 129, true, '🥤'], ['Aloo Tikki Burger', 'Burgers', 129, true, '🍔']],
  Biryani: [['Hyderabadi Chicken Biryani', 'Biryani', 299, false, '🍛'], ['Paneer Biryani', 'Biryani', 249, true, '🍛'], ['Mutton Biryani', 'Biryani', 399, false, '🍛'], ['Chicken 65', 'Starters', 219, false, '🍗'], ['Boondi Raita', 'Sides', 49, true, '🥣'], ['Gulab Jamun', 'Desserts', 79, true, '🍮']],
  Chinese: [['Veg Hakka Noodles', 'Noodles', 179, true, '🍜'], ['Chilli Chicken', 'Starters', 249, false, '🍗'], ['Veg Manchurian', 'Starters', 199, true, '🥟'], ['Schezwan Fried Rice', 'Rice', 189, true, '🍚'], ['Veg Momos', 'Starters', 129, true, '🥟'], ['Hot & Sour Soup', 'Soups', 109, true, '🍲']],
  'South Indian': [['Masala Dosa', 'Dosa', 99, true, '🥞'], ['Idli Sambar', 'Breakfast', 69, true, '🍚'], ['Medu Vada', 'Breakfast', 79, true, '🍩'], ['Mysore Masala Dosa', 'Dosa', 129, true, '🥞'], ['Filter Coffee', 'Beverages', 40, true, '☕'], ['Rava Kesari', 'Desserts', 59, true, '🍮']],
  Desserts: [['Chocolate Brownie', 'Desserts', 119, true, '🍫'], ['Red Velvet Cake Slice', 'Cakes', 149, true, '🍰'], ['Vanilla Sundae', 'Ice Cream', 139, true, '🍨'], ['Rasmalai', 'Indian Sweets', 99, true, '🍮'], ['Belgian Waffle', 'Desserts', 169, true, '🧇'], ['Cold Coffee', 'Beverages', 119, true, '☕']],
  Healthy: [['Quinoa Salad Bowl', 'Salads', 249, true, '🥗'], ['Grilled Chicken Salad', 'Salads', 299, false, '🥗'], ['Avocado Toast', 'Breakfast', 199, true, '🥑'], ['Green Smoothie', 'Beverages', 149, true, '🥤'], ['Protein Wrap', 'Wraps', 229, false, '🌯'], ['Fruit Bowl', 'Bowls', 129, true, '🍓']],
  'Street Food': [['Pani Puri', 'Chaat', 59, true, '🥟'], ['Pav Bhaji', 'Mains', 129, true, '🍲'], ['Vada Pav', 'Snacks', 39, true, '🍔'], ['Samosa Chaat', 'Chaat', 79, true, '🥟'], ['Egg Roll', 'Rolls', 99, false, '🌯'], ['Masala Chai', 'Beverages', 25, true, '☕']],
  'North Indian': [['Butter Chicken', 'Curries', 329, false, '🍗'], ['Paneer Butter Masala', 'Curries', 279, true, '🧀'], ['Dal Makhani', 'Curries', 219, true, '🍲'], ['Butter Naan', 'Breads', 49, true, '🫓'], ['Jeera Rice', 'Rice', 129, true, '🍚'], ['Sweet Lassi', 'Beverages', 89, true, '🥛']],
};

const OPTIONS = (cat) => cat === 'Beverages' || cat === 'Desserts' || cat === 'Ice Cream' || cat === 'Cakes'
  ? [{ group: 'Size', type: 'single', choices: [{ label: 'Regular', price: 0 }, { label: 'Large', price: 40 }] }]
  : [
      { group: 'Size', type: 'single', choices: [{ label: 'Regular', price: 0 }, { label: 'Large', price: 60 }] },
      { group: 'Spice Level', type: 'single', choices: [{ label: 'Mild', price: 0 }, { label: 'Medium', price: 0 }, { label: 'Hot', price: 0 }] },
      { group: 'Add-ons', type: 'multi', choices: [{ label: 'Extra cheese', price: 30 }, { label: 'Extra sauce', price: 20 }, { label: 'Raita / Dip', price: 25 }] },
    ];

const R = [
  ['Pizza Palace', '🍕', ['Pizza'], 4.5, 1200, 30, 2, '50% OFF up to ₹100', 2.1, true, 'MG Road'],
  ['Burger Barn', '🍔', ['Burger'], 4.2, 860, 25, 1, 'Free delivery', 1.4, true, 'Indiranagar'],
  ['Biryani Junction', '🍛', ['Biryani', 'North Indian'], 4.6, 2300, 40, 2, '20% OFF', 3.5, true, 'Koramangala'],
  ['Dragon Wok', '🥡', ['Chinese'], 4.1, 540, 35, 2, 'Buy 1 Get 1 on starters', 4.2, true, 'HSR Layout'],
  ['Dosa Corner', '🥞', ['South Indian'], 4.4, 1500, 20, 1, 'Free filter coffee above ₹299', 1.1, true, 'Jayanagar'],
  ['Sweet Tooth', '🍰', ['Desserts'], 4.7, 980, 25, 2, 'Flat ₹75 OFF', 2.8, false, 'Church Street'],
  ['Green Bowl', '🥗', ['Healthy'], 4.3, 410, 30, 3, '10% OFF', 5.0, true, 'Whitefield'],
  ['Chaat Street', '🥟', ['Street Food'], 4.0, 700, 20, 1, 'Free delivery', 0.9, true, 'Malleshwaram'],
  ['Punjabi Tadka', '🍗', ['North Indian'], 4.4, 1800, 45, 2, '15% OFF', 6.2, false, 'JP Nagar'],
  ['Slice & Spice', '🍕', ['Pizza', 'Burger'], 4.0, 320, 35, 2, 'Free garlic bread', 7.5, true, 'Electronic City'],
];

const REVIEWS = [
  ['Aarav', 5, 'Absolutely loved it! Hot, fresh and delivered on time.'],
  ['Meera', 4, 'Great taste and good portions. Packaging could be better.'],
  ['Rohan', 5, 'My go-to place every weekend. Never disappoints.'],
  ['Sana', 3, 'Good food but delivery took a bit longer than expected.'],
];

const BLOGS = [
  ['10-best-street-foods', '10 Street Foods You Must Try This Season', 'From pani puri to vada pav, a tour of India’s favourite bites.', '🥟', 'Street Food'],
  ['biryani-guide', 'The Ultimate Biryani Guide', 'Hyderabadi, Lucknowi, Kolkata — what makes each style special.', '🍛', 'Guides'],
  ['healthy-eating-tips', 'Healthy Eating While Ordering In', 'Simple swaps that keep your delivery meals light and nutritious.', '🥗', 'Health'],
  ['pizza-origins', 'The Story Behind Your Favourite Pizza', 'How a Neapolitan street snack conquered the world.', '🍕', 'Food Stories'],
  ['dessert-trends', 'Dessert Trends Everyone Is Craving', 'Molten cakes, loaded waffles and the rise of Indian fusion sweets.', '🍰', 'Trends'],
  ['behind-the-kitchen', 'Behind the Kitchen: A Restaurant Partner’s Day', 'What really happens between you tapping “Place Order” and the doorbell.', '👨‍🍳', 'Restaurants'],
].map(([slug, title, excerpt, emoji, category], i) => ({
  slug, title, excerpt, emoji, category, author: ['Priya Sharma', 'Rahul Verma', 'Ananya Rao'][i % 3],
  date: `2026-0${(i % 9) + 1}-1${i}`,
  content: [
    excerpt,
    'Food is more than fuel — it is culture, comfort and community. Whether you are craving something familiar or exploring a new cuisine, the right restaurant makes all the difference.',
    'Look for restaurants with consistent ratings, honest reviews and reasonable delivery times. Customise your dishes to suit your taste and try a new cuisine every week.',
    'At Foodie, we partner with local kitchens so every order supports small businesses. Happy eating!',
  ],
}));

async function seed(force) {
  const restCount = await Restaurant.countDocuments();
  const blogCount = await Blog.countDocuments();

  if (force) {
    await Restaurant.deleteMany({});
    await Blog.deleteMany({});
  }

  const docs = R.map(([name, emoji, cuisine, rating, reviewsCount, deliveryTime, priceRange, offer, distance, isOpen, address], ri) => ({
    name, emoji, cuisine, rating, reviewsCount, deliveryTime, priceRange, offer, distance, isOpen,
    address: `${address}, Bengaluru`,
    menu: cuisine.flatMap((c) => D[c]).map(([n, category, price, veg, e], i) => ({
      name: n, category, price, veg, emoji: e,
      description: `Freshly prepared ${n.toLowerCase()} made with quality ingredients by ${name}.`,
      rating: Math.round((3.8 + ((i * 7 + ri * 3) % 12) / 10) * 10) / 10,
      options: OPTIONS(category),
    })),
    reviews: REVIEWS.map(([user, r, comment]) => ({ user, rating: r, comment })),
  }));

  let seededAny = false;
  if (force || restCount === 0) {
    await Restaurant.insertMany(docs);
    seededAny = true;
  }
  if (force || blogCount === 0) {
    await Blog.insertMany(BLOGS);
    seededAny = true;
  }
  if (seededAny) console.log('Database seeded');
}

module.exports = { seed };
if (require.main === module) {
  require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
  connectDB()
    .then(() => seed(true))
    .then(() => process.exit(0));
}

