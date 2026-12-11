const mongoose = require('mongoose');
const { mongodbUri } = require('../src/config/env');
const User = require('../src/models/User');

const requiredVars = [
  'SEED_ADMIN_EMAIL',
  'SEED_ADMIN_PASSWORD',
  'SEED_OFFICER_EMAIL',
  'SEED_OFFICER_PASSWORD',
];

async function seed() {
  const missing = requiredVars.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing seed environment variables: ${missing.join(', ')}`);
  }
  if (!mongodbUri) {
    throw new Error('MONGODB_URI is missing. Copy .env.example to .env and set it.');
  }

  await mongoose.connect(mongodbUri, { serverSelectionTimeoutMS: 10000 });

  const accounts = [
    {
      email: process.env.SEED_ADMIN_EMAIL,
      password: process.env.SEED_ADMIN_PASSWORD,
      role: 'osas',
    },
    {
      email: process.env.SEED_OFFICER_EMAIL,
      password: process.env.SEED_OFFICER_PASSWORD,
      role: 'officer',
    },
  ];

  for (const account of accounts) {
    const email = account.email.trim().toLowerCase();
    const passwordHash = await User.hashPassword(account.password);
    await User.updateOne(
      { email },
      { $set: { passwordHash, role: account.role, active: true } },
      { upsert: true, runValidators: true },
    );
    console.log(`Seeded ${account.role} account: ${email}`);
  }
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
