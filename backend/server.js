import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import { connectDB, disconnectDB } from './config/db.js';
import { seedDatabase } from './seed.js';
import authRoutes from './routes/auth.js';
import bookRoutes from './routes/books.js';
import memberRoutes from './routes/members.js';
import loanRoutes from './routes/loans.js';
import statsRoutes from './routes/stats.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/stats', statsRoutes);

app.use(notFound);
app.use(errorHandler);

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set. Copy backend/.env.example to backend/.env first.');
  process.exit(1);
}

const { usingMemory } = await connectDB();

/**
 * The in-memory database is brand new on every boot, and `npm run seed` in a
 * separate process would create a second, unrelated instance. So when we are on
 * that path, seed ourselves, otherwise the app starts with an empty catalogue
 * and no way to log in.
 */
if (usingMemory) {
  console.log('Seeding the in-memory database...');
  await seedDatabase();
}

const server = app.listen(PORT, () =>
  console.log(`API listening on http://localhost:${PORT}`)
);

/** Shut the in-memory database down cleanly so Ctrl+C does not leave it running. */
const shutdown = async (signal) => {
  console.log(`\n${signal} received, shutting down`);
  server.close();
  await disconnectDB();
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

export default app;
