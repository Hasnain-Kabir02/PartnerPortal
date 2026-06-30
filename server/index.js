import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import pool from './config/db.js';

// Routers
import authRouter from './routes/auth.js';
import leadsRouter from './routes/leads.js';
import meetingsRouter from './routes/meetings.js';
import projectsRouter from './routes/projects.js';
import agreementsRouter from './routes/agreements.js';
import messagesRouter from './routes/messages.js';
import notificationsRouter from './routes/notifications.js';
import dashboardRouter from './routes/dashboard.js';
import reportsRouter from './routes/reports.js';

import { protect } from './middleware/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true
}));
app.use(express.json());
app.use(cookieParser());

// Test Route
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Betopia API is running.' });
});

// Routing
app.use('/api/auth', authRouter);
app.use('/api/leads', leadsRouter);
app.use('/api/meetings', meetingsRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/agreements', agreementsRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/reports', reportsRouter);

/**
 * @route   PATCH /api/users/preferences
 * @desc    Toggle dark mode in user preferences
 * @access  Private
 */
app.patch('/api/users/preferences', protect, async (req, res) => {
  const { dark_mode } = req.body;
  const userId = req.user.id;

  if (dark_mode === undefined) {
    return res.status(400).json({ message: 'dark_mode parameter is required.' });
  }

  try {
    await pool.query('UPDATE users SET dark_mode = $1 WHERE id = $2', [dark_mode, userId]);
    res.status(200).json({ message: 'Preferences updated successfully.', dark_mode });
  } catch (error) {
    console.error('Error updating user preferences:', error);
    res.status(500).json({ message: 'Failed to update preferences.' });
  }
});

// 404 Route handler
app.use((req, res, next) => {
  res.status(404).json({ message: 'API Endpoint not found.' });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.stack);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

// Verify DB Connection and Start Server
pool.query('SELECT 1')
  .then(() => {
    app.listen(PORT, () => {
      console.log(`=================================================`);
      console.log(`Betopia Server listening on: http://localhost:${PORT}`);
      console.log(`=================================================`);
    });
  })
  .catch((err) => {
    console.error('Database connection failed. Server not started:', err);
  });
