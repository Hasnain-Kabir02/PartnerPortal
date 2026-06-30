import express from 'express';
import pool from '../config/db.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { logEvent } from '../utils/logger.js';

const router = express.Router();

/**
 * @route   GET /api/meetings
 * @desc    Get meetings list scoped by user role (for calendar/list view)
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  const { role, email, id: userId } = req.user;

  try {
    let result;
    if (role === 'psm') {
      // PSM sees all meetings
      result = await pool.query(`
        SELECT m.*, l.company as lead_company, l.name as lead_name
        FROM meetings m
        LEFT JOIN leads l ON m.lead_id = l.id
        ORDER BY m.date ASC, m.time ASC
      `);
    } else {
      // Partners and Clients only see meetings where they are listed as attendees
      result = await pool.query(
        `SELECT m.*, l.company as lead_company, l.name as lead_name
         FROM meetings m
         LEFT JOIN leads l ON m.lead_id = l.id
         WHERE $1 = ANY(m.attendees)
         ORDER BY m.date ASC, m.time ASC`,
        [email]
      );
    }

    res.status(200).json({ meetings: result.rows });
  } catch (error) {
    console.error('Error fetching meetings:', error);
    res.status(500).json({ message: 'Failed to fetch meetings.' });
  }
});

/**
 * @route   POST /api/meetings
 * @desc    Schedule a new meeting (creates notifications for attendees)
 * @access  Private (PSM)
 */
router.post('/', protect, restrictTo('psm'), async (req, res) => {
  const { title, date, time, attendees, notes, lead_id } = req.body;
  const userId = req.user.id;

  if (!title || !date || !time || !attendees || !Array.isArray(attendees)) {
    return res.status(400).json({ 
      message: 'Title, date, time, and attendees array are required.' 
    });
  }

  try {
    const insertQuery = `
      INSERT INTO meetings (title, date, time, attendees, notes, status, lead_id, created_by)
      VALUES ($1, $2, $3, $4, $5, 'Scheduled', $6, $7)
      RETURNING *
    `;

    const result = await pool.query(insertQuery, [
      title,
      date,
      time,
      attendees, // TEXT[]
      notes || null,
      lead_id || null,
      userId
    ]);

    const newMeeting = result.rows[0];

    // Log Activity in Lead feed if linked
    if (lead_id) {
      await pool.query(
        `INSERT INTO activities (lead_id, user_id, action, details) VALUES ($1, $2, $3, $4)`,
        [lead_id, userId, 'Meeting Scheduled', `Meeting "${title}" scheduled for ${date} at ${time}.`]
      );
    }

    // Generate notifications for attendees registered in the portal
    for (const attendeeEmail of attendees) {
      // Find user matching attendee email
      const userRes = await pool.query('SELECT id FROM users WHERE email = $1', [attendeeEmail]);
      if (userRes.rowCount > 0) {
        const attendeeUserId = userRes.rows[0].id;
        
        // Don't notify the creator
        if (attendeeUserId !== userId) {
          await pool.query(
            `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'meeting')`,
            [
              attendeeUserId,
              'New Meeting Scheduled',
              `You have been invited to a meeting: "${title}" on ${date} at ${time}.`,
            ]
          );
        }
      }
    }

    await logEvent(userId, 'meeting_schedule', `Meeting "${title}" scheduled for ${date}.`, req);

    res.status(201).json({ meeting: newMeeting });
  } catch (error) {
    console.error('Error creating meeting:', error);
    res.status(500).json({ message: 'Failed to schedule meeting.' });
  }
});

/**
 * @route   PATCH /api/meetings/:id
 * @desc    Update meeting details or status (Scheduled, Completed, Cancelled)
 * @access  Private (PSM)
 */
router.patch('/:id', protect, restrictTo('psm'), async (req, res) => {
  const { status, title, date, time, attendees, notes } = req.body;
  const meetingId = parseInt(req.params.id);
  const userId = req.user.id;

  try {
    const checkRes = await pool.query('SELECT * FROM meetings WHERE id = $1', [meetingId]);
    if (checkRes.rowCount === 0) {
      return res.status(404).json({ message: 'Meeting not found.' });
    }
    const meeting = checkRes.rows[0];

    // Build update dynamic query
    let updateFields = [];
    let queryParams = [];
    let paramCounter = 1;

    if (status) {
      updateFields.push(`status = $${paramCounter++}`);
      queryParams.push(status);
    }
    if (title) {
      updateFields.push(`title = $${paramCounter++}`);
      queryParams.push(title);
    }
    if (date) {
      updateFields.push(`date = $${paramCounter++}`);
      queryParams.push(date);
    }
    if (time) {
      updateFields.push(`time = $${paramCounter++}`);
      queryParams.push(time);
    }
    if (attendees && Array.isArray(attendees)) {
      updateFields.push(`attendees = $${paramCounter++}`);
      queryParams.push(attendees);
    }
    if (notes !== undefined) {
      updateFields.push(`notes = $${paramCounter++}`);
      queryParams.push(notes);
    }

    if (updateFields.length === 0) {
      return res.status(200).json({ meeting });
    }

    queryParams.push(meetingId);
    const updateQuery = `
      UPDATE meetings 
      SET ${updateFields.join(', ')} 
      WHERE id = $${paramCounter} 
      RETURNING *
    `;

    const result = await pool.query(updateQuery, queryParams);
    const updatedMeeting = result.rows[0];

    // Log status transition activity
    if (status && status !== meeting.status && meeting.lead_id) {
      await pool.query(
        `INSERT INTO activities (lead_id, user_id, action, details) VALUES ($1, $2, $3, $4)`,
        [meeting.lead_id, userId, 'Meeting Status Updated', `Meeting "${meeting.title}" status updated to ${status}.`]
      );
    }

    await logEvent(userId, 'meeting_update', `Meeting ${meetingId} details updated.`, req);

    res.status(200).json({ meeting: updatedMeeting });
  } catch (error) {
    console.error('Error updating meeting:', error);
    res.status(500).json({ message: 'Failed to update meeting.' });
  }
});

export default router;
