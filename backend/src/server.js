const app = require('./app');
const { port } = require('./config/env');
const { connectToMongoDB, disconnectFromMongoDB } = require('./config/db');

async function start() {
  await connectToMongoDB();

  const server = app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await disconnectFromMongoDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch(() => {
  console.error('Failed to start server. Check the MongoDB connection and MONGODB_URI.');
  process.exit(1);
});
