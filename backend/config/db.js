import mongoose from 'mongoose';

/**
 * Holds the in-memory MongoDB instance when we fall back to it, so that
 * stopServer() can shut it down cleanly on exit.
 */
let memoryServer = null;

/**
 * Connect to MongoDB.
 *
 * If MONGO_URI is set we use it (local mongod, Atlas, Docker, anything).
 * If it is blank we spin up an ephemeral in-memory MongoDB instead, so the
 * project can be cloned and run without installing a database first. The
 * in-memory database is wiped when the process exits, which is fine for a
 * demo but is why the README tells you to set MONGO_URI for real use.
 */
export async function connectDB() {
  let uri = process.env.MONGO_URI?.trim();
  let usingMemory = false;

  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('smart-library');
    usingMemory = true;
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);

  const label = usingMemory
    ? 'in-memory MongoDB (data is not persisted, set MONGO_URI to keep it)'
    : mongoose.connection.host;
  console.log(`MongoDB connected: ${label}`);

  return { usingMemory };
}

/** Close the mongoose connection and the in-memory server, if we started one. */
export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
