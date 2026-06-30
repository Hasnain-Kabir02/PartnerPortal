import express from 'express';
import pool from '../config/db.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   GET /api/notifications
 * @desc    Get all notifications for the authenticated user
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  const userId = req.user.id;

  try {
    const result = await pool.query(
      `SELECT * FROM notifications 
       WHERE user_id = $1 
       ORDER BY created_at DESC`,
      [userId]
    );

    res.status(200).json({ notifications: result.rows });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Failed to fetch notifications.' });
  }
});

/**
 * @route   PATCH /api/notifications/mark-all-read
 * @desc    Mark all notifications as read for the authenticated user
 * @access  Private
 */
router.patch('/mark-all-read', protect, async (req, res) => {
  const userId = req.user.id;

  try {
    await pool.query(
      `UPDATE notifications 
       SET is_read = true 
       WHERE user_id = $1`,
      [userId]
    );

    res.status(200).json({ message: 'All notifications marked as read.' });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ message: 'Failed to update notifications.' });
  }
});

/**
 * @route   PATCH /api/notifications/:id/read
 * @desc    Mark a specific notification as read
 * @access  Private
 */
router.patch('/:id/read', protect, async (req, res) => {
  const notificationId = parseInt(req.params.id);
  const userId = req.user.id;

  try {
    // Verify ownership
    const checkRes = await pool.query('SELECT user_id FROM notifications WHERE id = $1', [notificationId]);
    if (checkRes.rowCount === 0) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    if (checkRes.rows[0].user_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized.' });
    }

    const result = await pool.query(
      `UPDATE notifications 
       SET is_read = true 
       WHERE id = $1 RETURNING *`,
      [notificationId]
    );

    res.status(200).json({ notification: result.rows[0] });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Failed to update notification.' });
  }
});

export default router;
