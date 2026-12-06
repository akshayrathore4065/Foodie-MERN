// Promote an existing user to admin.
// Usage:  node scripts/promoteAdmin.js you@example.com
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const connectDB = require('../config/db');
const { User } = require('../models');

const email = (process.argv[2] || '').trim().toLowerCase();
if (!email) {
  console.error('Usage: node scripts/promoteAdmin.js <email>');
  process.exit(1);
}

connectDB()
  .then(async () => {
    const user = await User.findOne({ email });
    if (!user) {
      console.error(`No user found with email: ${email}`);
      process.exit(1);
    }
    user.role = 'admin';
    await user.save();
    console.log(`Done — ${email} is now an admin.`);
    process.exit(0);
  })
  .catch((e) => {
    console.error('Failed:', e.message);
    process.exit(1);
  });
