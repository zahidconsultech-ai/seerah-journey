import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import chapterRoutes from './routes/chapterRoutes.js';
import quizRoutes from './routes/quizRoutes.js';
import leaderboardRoutes from './routes/leaderboardRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import pdfRoutes from './routes/pdfRoutes.js';
import importBatchRoutes from './routes/importBatchRoutes.js';
import mcqRoutes from './routes/mcqRoutes.js';

dotenv.config();

const app = express();

// Dynamically allow configured deployed frontend URL(s) + dev/Capacitor origins
const configuredOrigins = [process.env.FRONTEND_URL, process.env.CLIENT_URL]
  .filter(Boolean)
  .flatMap((val) => val.split(',').map((s) => s.trim().replace(/\/+$/, '')))
  .filter(Boolean);

const allowedOrigins = new Set([
  ...configuredOrigins,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:4173',
  'http://localhost',
  'https://localhost',
  'capacitor://localhost',
]);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.has(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Ensure cached MongoDB Atlas connection is active before handling API requests
app.use(async (_req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({
      status: 'error',
      db: 'disconnected',
      message: err.message || 'Database connection failed',
    });
  }
});

app.get('/api/health', (_req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({
    status: 'ok',
    version: '4.0.0',
    db: dbConnected ? 'connected' : 'disconnected',
    service: 'Seerah Journey API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/chapters', chapterRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/pdfs', pdfRoutes);
app.use('/api/import-batches', importBatchRoutes);
app.use('/api/mcqs', mcqRoutes);

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || 400;
  res.status(status).json({ message: err.message || 'Server error occurred' });
});

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`Seerah Journey backend listening on http://localhost:${PORT}`);
    });
  });
}

export default app;
