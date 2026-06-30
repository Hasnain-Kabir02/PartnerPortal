import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

/**
 * Middleware to protect routes and verify JWT token in httpOnly cookie
 */
export const protect = async (req, res, next) => {
  let token = null;
  
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({ message: 'Authentication required. Please log in.' });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch user and attach to request
    const userRes = await pool.query(
      'SELECT id, name, email, role, dark_mode FROM users WHERE id = $1',
      [decoded.id]
    );

    if (userRes.rowCount === 0) {
      return res.status(401).json({ message: 'The user session is invalid. Please log in again.' });
    }

    req.user = userRes.rows[0];
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token. Please log in again.' });
  }
};

/**
 * Middleware to restrict access based on user roles
 * @param {...string} roles - Permitted roles ('psm', 'partner', 'client')
 */
export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: 'Forbidden. You do not have permission to access this resource.' 
      });
    }
    next();
  };
};
