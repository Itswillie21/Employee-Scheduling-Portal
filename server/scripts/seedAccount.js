require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Run once to create a manager who can then add employee accounts.
// Keep the credentials in local .env file, not in GitHub.
async function seed() {
  const role = process.argv[2];
  const { MONGO_URI, SEED_USERNAME, SEED_PASSWORD } = process.env;
  if (!['manager', 'administrator'].includes(role)) throw new Error('Use npm run seed:manager or npm run seed:admin.');
  if (!MONGO_URI || !SEED_USERNAME || !SEED_PASSWORD || SEED_PASSWORD.length < 10) {
    throw new Error('Set MONGO_URI, SEED_USERNAME, and SEED_PASSWORD (at least 10 characters) in .env.');
  }
  await mongoose.connect(MONGO_URI);
  const username = SEED_USERNAME.toLowerCase().trim();
  if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new Error('Invalid seed username.');
  const existing = await User.findOne({ username });
  if (existing) { console.log('Username already exists. Account was not changed.'); return; }
  const user = await User.create({
    firstName: process.env.SEED_FIRST_NAME?.trim() || 'Team',
    lastName: process.env.SEED_LAST_NAME?.trim() || 'Account',
    username,
    passwordHash: await bcrypt.hash(SEED_PASSWORD, 12),
    role
  });
  console.log(`Created ${user.role} account: ${user.username}`);
  console.log('Remove SEED_USERNAME and SEED_PASSWORD from .env now.');
}
seed().catch(e => { console.error(e.message); process.exitCode = 1; }).finally(async () => mongoose.disconnect());
