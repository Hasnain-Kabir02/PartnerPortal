import express from 'express';
import pool from '../config/db.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   GET /api/messages/:leadId
 * @desc    Get all chat messages for a specific lead thread
 * @access  Private (PSM, Partner, Client)
 */
router.get('/:leadId', protect, async (req, res) => {
  const leadId = parseInt(req.params.leadId);
  const { role, id: userId, email: userEmail } = req.user;

  try {
    // 1. Validate access to this lead's messaging thread
    const leadRes = await pool.query('SELECT * FROM leads WHERE id = $1', [leadId]);
    if (leadRes.rowCount === 0) {
      return res.status(404).json({ message: 'Lead not found.' });
    }
    const lead = leadRes.rows[0];

    let hasAccess = false;
    if (role === 'psm') {
      hasAccess = true;
    } else if (role === 'partner' && lead.referrer_id === userId) {
      hasAccess = true;
    } else if (role === 'client' && lead.email === userEmail) {
      hasAccess = true;
    }

    if (!hasAccess) {
      return res.status(403).json({ message: 'Unauthorized. You do not have access to this lead chat.' });
    }

    // 2. Fetch messages
    const result = await pool.query(
      `SELECT m.*, u.name as sender_name, u.role as sender_role
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE m.lead_id = $1
       ORDER BY m.created_at ASC`,
      [leadId]
    );

    res.status(200).json({ messages: result.rows });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ message: 'Failed to fetch messages.' });
  }
});

/**
 * @route   POST /api/messages/:leadId
 * @desc    Post a new message in a lead thread (creates notifications for others)
 * @access  Private (PSM, Partner, Client)
 */
router.post('/:leadId', protect, async (req, res) => {
  const leadId = parseInt(req.params.leadId);
  const { message_text } = req.body;
  const { role, id: userId, email: userEmail, name: userName } = req.user;

  if (!message_text) {
    return res.status(400).json({ message: 'Message text is required.' });
  }

  try {
    // 1. Validate access
    const leadRes = await pool.query('SELECT * FROM leads WHERE id = $1', [leadId]);
    if (leadRes.rowCount === 0) {
      return res.status(404).json({ message: 'Lead not found.' });
    }
    const lead = leadRes.rows[0];

    let hasAccess = false;
    if (role === 'psm') {
      hasAccess = true;
    } else if (role === 'partner' && lead.referrer_id === userId) {
      hasAccess = true;
    } else if (role === 'client' && lead.email === userEmail) {
      hasAccess = true;
    }

    if (!hasAccess) {
      return res.status(403).json({ message: 'Unauthorized.' });
    }

    // 2. Save message
    const insertRes = await pool.query(
      `INSERT INTO messages (lead_id, sender_id, message_text)
       VALUES ($1, $2, $3) RETURNING *`,
      [leadId, userId, message_text]
    );
    const newMessage = insertRes.rows[0];

    // 3. Create notifications for the other participants
    const notificationTitle = `New Message from ${userName}`;
    const notificationMsg = `[Lead: ${lead.company}] "${message_text.slice(0, 50)}${message_text.length > 50 ? '...' : ''}"`;

    // Notify PSM if sender is Partner or Client
    if (role !== 'psm' && lead.assigned_psm_id) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'system')`,
        [lead.assigned_psm_id, notificationTitle, notificationMsg]
      );
    }

    // Notify Partner if sender is PSM or Client (and there is a referrer)
    if (role !== 'partner' && lead.referrer_id) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'system')`,
        [lead.referrer_id, notificationTitle, notificationMsg]
      );
    }

    // Notify Client if sender is PSM or Partner
    if (role !== 'client') {
      // Find client user
      const clientUserRes = await pool.query('SELECT id FROM users WHERE email = $1 AND role = \'client\'', [lead.email]);
      if (clientUserRes.rowCount > 0) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'system')`,
          [clientUserRes.rows[0].id, notificationTitle, notificationMsg]
        );
      }
    }

    // Log Activity (brief message notification in lead activity)
    await pool.query(
      `INSERT INTO activities (lead_id, user_id, action, details) VALUES ($1, $2, $3, $4)`,
      [leadId, userId, 'Message Sent', `Sent message: "${message_text.slice(0, 40)}..."`]
    );

    res.status(201).json({ message: { ...newMessage, sender_name: userName, sender_role: role } });
  } catch (error) {
    console.error('Error posting message:', error);
    res.status(500).json({ message: 'Failed to send message.' });
  }
});

export default router;
