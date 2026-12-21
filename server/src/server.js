import mongoose from 'mongoose';

let env;
try {
  ({ env } = await import('./config/env.js'));
} catch (err) {
  console.error(`\n${err.message}\n`);
  process.exit(1);
}

const { connectDB } = await import('./config/db.js');
const { default: app } = await import('./app.js');

try {
  await connectDB();
  console.log('MongoDB connected');
} catch (err) {
  console.error(`\nCould not connect to MongoDB: ${err.message}`);
  console.error('Check MONGO_URI in server/.env and that your IP is allowed in Atlas > Network Access.\n');
  process.exit(1);
}

const server = app.listen(env.PORT, () => console.log(`ApplyTrack API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`));

const shutdown = (signal) => {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
