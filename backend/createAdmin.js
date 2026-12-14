const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const ADMIN_EMAIL = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const ADMIN_PASSWORD = String(process.env.ADMIN_PASSWORD || '');

if (!ADMIN_EMAIL || ADMIN_PASSWORD.length < 8) {
  console.error('❌ Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in backend/.env before running.');
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URI, {
  family: 4,
  serverSelectionTimeoutMS: 10000,
}).then(async () => {
  const User = require('./models/User');
  const existing = await User.findOne({ email: ADMIN_EMAIL });
  if (existing) {
    console.log('ℹ️ Admin account already exists; refusing to overwrite existing credentials.');
    process.exit(0);
  }
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await User.create({
    name: 'MediStore Admin',
    email: ADMIN_EMAIL,
    password: hash,
    role: 'admin',
  });
  console.log('✅ Admin account created for', ADMIN_EMAIL);
  process.exit(0);
}).catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
