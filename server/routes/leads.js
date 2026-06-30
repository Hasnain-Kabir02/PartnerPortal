import express from 'express';
import pool from '../config/db.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { calculateLeadScore } from '../utils/score.js';
import { logEvent } from '../utils/logger.js';
import { sendEmailStub } from '../utils/mailer.js';
import bcrypt from 'bcryptjs';

const router = express.Router();

/**
 * @route   GET /api/leads
 * @desc    Get leads list scoped by user role (with optional status filter)
 * @access  Private (PSM, Partner)
 */
router.get('/', protect, restrictTo('psm', 'partner'), async (req, res) => {
  const { status } = req.query;
  const { role, id: userId } = req.user;

  try {
    let queryText = `
      SELECT l.*, 
             u.name as referrer_name, 
             p.name as psm_name
      FROM leads l
      LEFT JOIN users u ON l.referrer_id = u.id
      LEFT JOIN users p ON l.assigned_psm_id = p.id
    `;
    let queryParams = [];

    if (role === 'partner') {
      queryText += ` WHERE l.referrer_id = $1`;
      queryParams.push(userId);

      if (status) {
        queryText += ` AND l.status = $2`;
        queryParams.push(status);
      }
    } else {
      // PSM sees everything
      if (status) {
        queryText += ` WHERE l.status = $1`;
        queryParams.push(status);
      }
    }

    queryText += ` ORDER BY l.lead_score DESC, l.created_at DESC`;

    const result = await pool.query(queryText, queryParams);
    res.status(200).json({ leads: result.rows });
  } catch (error) {
    console.error('Error fetching leads:', error);
    res.status(500).json({ message: 'Failed to fetch leads.' });
  }
});

/**
 * @route   POST /api/leads
 * @desc    Create/Register a new lead
 * @access  Private (PSM, Partner)
 */
router.post('/', protect, restrictTo('psm', 'partner'), async (req, res) => {
  const { name, email, phone, company, value, type, assigned_psm_id } = req.body;
  const { role, id: userId, name: userName } = req.user;

  if (!name || !email || !company) {
    return res.status(400).json({ message: 'Name, email, and company are required.' });
  }

  try {
    let referrerId = null;
    let psmId = assigned_psm_id || 1; // Default to first PSM if none specified
    let leadType = type || 'client';
    let leadValue = value ? parseFloat(value) : 0.00;

    if (role === 'partner') {
      referrerId = userId;
      psmId = 1; // Partner leads are assigned to the primary PSM (Alex Kim)
      leadType = 'client'; // Partner registers client leads
    } else {
      referrerId = req.body.referrer_id || null;
    }

    const insertQuery = `
      INSERT INTO leads (name, email, phone, company, status, value, type, referrer_id, assigned_psm_id)
      VALUES ($1, $2, $3, $4, 'EOI', $5, $6, $7, $8)
      RETURNING *
    `;

    const result = await pool.query(insertQuery, [
      name,
      email,
      phone || null,
      company,
      leadValue,
      leadType,
      referrerId,
      psmId
    ]);

    const newLead = result.rows[0];

    // Log activity
    await pool.query(
      `INSERT INTO activities (lead_id, user_id, action, details) VALUES ($1, $2, $3, $4)`,
      [
        newLead.id,
        userId,
        'Lead Registered',
        `${role === 'partner' ? 'Partner ' + userName : 'PSM ' + userName} registered this lead.`
      ]
    );

    // Calculate lead score
    await calculateLeadScore(newLead.id);

    // Create system notification for assigned PSM
    if (psmId) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'deal')`,
        [
          psmId,
          'New Lead Assigned',
          `New lead ${name} from ${company} has been registered and assigned to you.`,
        ]
      );
    }

    await logEvent(userId, 'lead_registration', `Lead ${name} (${company}) registered.`, req);

    res.status(201).json({ lead: newLead });
  } catch (error) {
    console.error('Error creating lead:', error);
    res.status(500).json({ message: 'Failed to register lead.' });
  }
});

/**
 * @route   PATCH /api/leads/:id/status
 * @desc    Update lead pipeline status (updates Kanban column)
 * @access  Private (PSM, Partner)
 */
router.patch('/:id/status', protect, restrictTo('psm', 'partner'), async (req, res) => {
  const { status } = req.body;
  const leadId = parseInt(req.params.id);
  const { role, id: userId, name: userName } = req.user;

  if (!status) {
    return res.status(400).json({ message: 'Status is required.' });
  }

  const validStatuses = ['EOI', 'Qualified', 'Proposition', 'Hold', 'Won', 'Lost'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid status value.' });
  }

  try {
    // Check if lead exists and check access
    const checkLead = await pool.query('SELECT * FROM leads WHERE id = $1', [leadId]);
    if (checkLead.rowCount === 0) {
      return res.status(404).json({ message: 'Lead not found.' });
    }

    const lead = checkLead.rows[0];

    if (role === 'partner' && lead.referrer_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized. You can only update your own leads.' });
    }

    const oldStatus = lead.status;
    if (oldStatus === status) {
      return res.status(200).json({ lead });
    }

    // Update status
    const updateRes = await pool.query(
      'UPDATE leads SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, leadId]
    );
    const updatedLead = updateRes.rows[0];

    // Log Activity
    await pool.query(
      `INSERT INTO activities (lead_id, user_id, action, details) VALUES ($1, $2, $3, $4)`,
      [leadId, userId, 'Status Updated', `Stage updated from ${oldStatus} to ${status}.`]
    );

    // Trigger Notification for Partner if status changes
    if (lead.referrer_id) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'deal')`,
        [
          lead.referrer_id,
          'Lead Status Updated',
          `Your referred lead ${lead.name} (${lead.company}) status changed to ${status}.`,
        ]
      );
      
      // Get partner email to send email stub
      const partnerRes = await pool.query('SELECT email FROM users WHERE id = $1', [lead.referrer_id]);
      if (partnerRes.rowCount > 0) {
        await sendEmailStub(
          partnerRes.rows[0].email,
          'Lead Status Update - Betopia Partner Portal',
          `Hello, \n\nThe status of your referred lead, ${lead.name} from ${lead.company}, has been updated to "${status}".\n\nBest Regards,\nBetopia Team`
        );
      }
    }

    // IF lead transitions to 'Won', automatically spin up project and sale order
    if (status === 'Won') {
      // 1. Check if project already exists
      const checkProject = await pool.query('SELECT id FROM projects WHERE lead_id = $1', [leadId]);
      if (checkProject.rowCount === 0) {
        // Find or create a Client User matching the lead's email
        let clientId = null;
        const clientRes = await pool.query('SELECT id, email FROM users WHERE email = $1 AND role = \'client\'', [lead.email]);
        
        if (clientRes.rowCount > 0) {
          clientId = clientRes.rows[0].id;
        } else {
          // Create new client user
          const salt = await bcrypt.genSalt(10);
          const defaultPassword = await bcrypt.hash('password123', salt);
          const createClientRes = await pool.query(
            `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, 'client') RETURNING id`,
            [lead.name, lead.email, defaultPassword]
          );
          clientId = createClientRes.rows[0].id;
          
          await logEvent(userId, 'client_auto_generation', `Client user account created for ${lead.email}.`, req);
        }

        // Create Project
        const projectRes = await pool.query(
          `INSERT INTO projects (name, lead_id, client_id, assigned_psm_id, status)
           VALUES ($1, $2, $3, $4, 'To Do') RETURNING *`,
          [`${lead.company} - Automation Portal`, leadId, clientId, lead.assigned_psm_id, 'To Do']
        );
        const newProject = projectRes.rows[0];

        // Create Default Milestones
        await pool.query(
          `INSERT INTO milestones (project_id, name, description, due_date, status) VALUES 
           ($1, 'Project Setup & Kickoff', 'Setup repository and environment configuration', CURRENT_DATE + INTERVAL '7 days', 'To Do'),
           ($1, 'Requirements Specifications', 'Define functional and operational criteria', CURRENT_DATE + INTERVAL '14 days', 'To Do')`,
          [newProject.id]
        );

        // Create Sale Order
        const orderNumber = `SO-${Date.now().toString().slice(-6)}-${leadId}`;
        await pool.query(
          `INSERT INTO sale_orders (lead_id, order_number, amount, details)
           VALUES ($1, $2, $3, $4)`,
          [leadId, orderNumber, lead.value, `Sale order automatically generated for deal Won: ${lead.company} - Automation Portal.`]
        );

        // Notify client
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'project')`,
          [
            clientId,
            'Project Initialized',
            `A new project "${newProject.name}" has been created for you by Betopia.`,
          ]
        );

        // Send email stub to client
        await sendEmailStub(
          lead.email,
          'Your Betopia Project Has Been Created',
          `Hello ${lead.name},\n\nWe are excited to work with you! Your project "${newProject.name}" has been initialized in our Partner Portal. You can log in with your email and the temporary password "password123" to track milestones.\n\nBest Regards,\nBetopia Team`
        );

        await pool.query(
          `INSERT INTO activities (lead_id, user_id, action, details) VALUES ($1, $2, $3, $4)`,
          [leadId, userId, 'Project Generated', `Project and Sale Order (${orderNumber}) created automatically.`]
        );
      }
    }

    // Recompute score
    await calculateLeadScore(leadId);

    // Audit Log
    await logEvent(userId, 'status_change', `Lead ${leadId} status changed from ${oldStatus} to ${status}.`, req);

    res.status(200).json({ lead: updatedLead });
  } catch (error) {
    console.error('Error updating lead status:', error);
    res.status(500).json({ message: 'Failed to update lead status.' });
  }
});

/**
 * @route   GET /api/leads/:id/activity
 * @desc    Get lead activity timeline
 * @access  Private (PSM, Partner)
 */
router.get('/:id/activity', protect, restrictTo('psm', 'partner'), async (req, res) => {
  const leadId = parseInt(req.params.id);
  const { role, id: userId } = req.user;

  try {
    // Access check
    const checkLead = await pool.query('SELECT referrer_id FROM leads WHERE id = $1', [leadId]);
    if (checkLead.rowCount === 0) {
      return res.status(404).json({ message: 'Lead not found.' });
    }

    if (role === 'partner' && checkLead.rows[0].referrer_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized.' });
    }

    const result = await pool.query(
      `SELECT a.*, u.name as user_name, u.role as user_role 
       FROM activities a
       LEFT JOIN users u ON a.user_id = u.id
       WHERE a.lead_id = $1
       ORDER BY a.created_at DESC`,
      [leadId]
    );

    res.status(200).json({ activities: result.rows });
  } catch (error) {
    console.error('Error fetching activities:', error);
    res.status(500).json({ message: 'Failed to fetch activity feed.' });
  }
});

/**
 * @route   POST /api/leads/:id/activity
 * @desc    Add a custom activity note to the lead
 * @access  Private (PSM, Partner)
 */
router.post('/:id/activity', protect, restrictTo('psm', 'partner'), async (req, res) => {
  const leadId = parseInt(req.params.id);
  const { action, details } = req.body;
  const { role, id: userId } = req.user;

  if (!action) {
    return res.status(400).json({ message: 'Action is required.' });
  }

  try {
    // Access check
    const checkLead = await pool.query('SELECT referrer_id FROM leads WHERE id = $1', [leadId]);
    if (checkLead.rowCount === 0) {
      return res.status(404).json({ message: 'Lead not found.' });
    }

    if (role === 'partner' && checkLead.rows[0].referrer_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized.' });
    }

    const result = await pool.query(
      `INSERT INTO activities (lead_id, user_id, action, details)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [leadId, userId, action, details || null]
    );

    await calculateLeadScore(leadId); // Recalculate lead score since activity happened

    res.status(201).json({ activity: result.rows[0] });
  } catch (error) {
    console.error('Error adding activity:', error);
    res.status(500).json({ message: 'Failed to add activity.' });
  }
});

export default router;
