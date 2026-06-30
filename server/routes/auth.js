import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { protect } from '../middleware/auth.js';
import { logEvent } from '../utils/logger.js';

const router = express.Router();

/**
 * Generate a JWT token containing user ID and role
 */
const signToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: '24h',
  });
};

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user and set cookie token
 * @access  Public
 */
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Please provide email and password.' });
  }

  try {
    const userRes = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userRes.rowCount === 0) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const user = userRes.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const token = signToken(user.id, user.role);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    });

    await logEvent(user.id, 'login', `${user.name} logged in successfully.`, req);

    res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        dark_mode: user.dark_mode,
      },
    });
  } catch (error) {
    console.error('Login route error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: 'All registration fields are required.' });
  }

  try {
    // Check if user already exists
    const checkUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (checkUser.rowCount > 0) {
      return res.status(400).json({ message: 'A user with this email already exists.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Save to database
    const newUserRes = await pool.query(
      'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, dark_mode',
      [name, email, hashedPassword, role]
    );
    const newUser = newUserRes.rows[0];

    // Sign and set token
    const token = signToken(newUser.id, newUser.role);
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000,
    });

    await logEvent(newUser.id, 'register', `User registered: ${newUser.name} (${newUser.role}).`, req);

    res.status(201).json({ user: newUser });
  } catch (error) {
    console.error('Registration route error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

/**
 * @route   POST /api/auth/logout
 * @desc    Clear cookies and terminate session
 * @access  Private
 */
router.post('/logout', protect, async (req, res) => {
  try {
    await logEvent(req.user.id, 'logout', `${req.user.name} logged out.`, req);
    res.clearCookie('token');
    res.status(200).json({ message: 'Logged out successfully.' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

/**
 * @route   GET /api/auth/me
 * @desc    Verify and retrieve active session profile
 * @access  Private
 */
router.get('/me', protect, (req, res) => {
  res.status(200).json({ user: req.user });
});

export default router;
