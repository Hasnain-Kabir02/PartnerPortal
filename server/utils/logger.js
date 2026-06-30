import pool from '../config/db.js';

/**
 * Log an audit event in the database
 * @param {number|null} userId 
 * @param {string} eventType 
 * @param {string} details 
 * @param {object|null} req - Express request object to extract IP address
 */
export const logEvent = async (userId, eventType, details, req = null) => {
  try {
    const ipAddress = req 
      ? req.ip || req.headers['x-forwarded-for'] || req.socket.remoteAddress 
      : null;
    
    await pool.query(
      'INSERT INTO audit_logs (user_id, event_type, details, ip_address) VALUES ($1, $2, $3, $4)',
      [userId, eventType, details, ipAddress]
    );
  } catch (error) {
    console.error('Failed to log audit event:', error);
  }
};
