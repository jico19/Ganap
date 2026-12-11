const mongoose = require('mongoose');
const { mongodbUri } = require('../src/config/env');

async function migrate() {
  if (!mongodbUri) {
    throw new Error('MONGODB_URI is missing. Copy .env.example to .env and set it.');
  }

  await mongoose.connect(mongodbUri, { serverSelectionTimeoutMS: 10000 });
  const organizations = mongoose.connection.db.collection('organizations');

  const published = await organizations.updateMany(
    { published: true, status: { $exists: false } },
    { $set: { status: 'published' }, $unset: { published: '' } },
  );
  const draft = await organizations.updateMany(
    { published: { $ne: true }, status: { $exists: false } },
    { $set: { status: 'draft' }, $unset: { published: '' } },
  );
  const cleaned = await organizations.updateMany(
    { published: { $exists: true } },
    { $unset: { published: '' } },
  );

  console.log(
    `Organization status migration: ${published.modifiedCount} published, ` +
      `${draft.modifiedCount} draft, ${cleaned.modifiedCount} legacy flags removed.`,
  );
}

migrate()
  .catch((err) => {
    console.error('Migration failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
