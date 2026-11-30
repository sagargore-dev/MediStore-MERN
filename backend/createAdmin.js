const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const User = require('./models/User');
  const hash = await bcrypt.hash('Admin@123', 10);
  await User.findOneAndUpdate(
    { email: 'admin@medistore.com' },
    { name: 'MediStore Admin', email: 'admin@medistore.com', password: hash, role: 'admin' },
    { upsert: true, new: true }
  );
  console.log('✅ Admin created!');
  console.log('📧 Email: admin@medistore.com');
  console.log('🔑 Password: Admin@123');
  process.exit(0);
}).catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
