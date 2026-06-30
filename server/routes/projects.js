import express from 'express';
import pool from '../config/db.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { logEvent } from '../utils/logger.js';
import { sendEmailStub } from '../utils/mailer.js';

const router = express.Router();

/**
 * @route   GET /api/projects
 * @desc    Get projects list scoped by role
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  const { role, id: userId } = req.user;

  try {
    let queryText = '';
    let queryParams = [];

    if (role === 'psm') {
      queryText = `
        SELECT p.*, l.company as client_company, u.name as client_name, psm.name as psm_name
        FROM projects p
        LEFT JOIN leads l ON p.lead_id = l.id
        LEFT JOIN users u ON p.client_id = u.id
        LEFT JOIN users psm ON p.assigned_psm_id = psm.id
        ORDER BY p.created_at DESC
      `;
    } else if (role === 'partner') {
      queryText = `
        SELECT p.*, l.company as client_company, u.name as client_name, psm.name as psm_name
        FROM projects p
        JOIN leads l ON p.lead_id = l.id
        LEFT JOIN users u ON p.client_id = u.id
        LEFT JOIN users psm ON p.assigned_psm_id = psm.id
        WHERE l.referrer_id = $1
        ORDER BY p.created_at DESC
      `;
      queryParams.push(userId);
    } else if (role === 'client') {
      queryText = `
        SELECT p.*, l.company as client_company, psm.name as psm_name, psm.email as psm_email
        FROM projects p
        LEFT JOIN leads l ON p.lead_id = l.id
        LEFT JOIN users psm ON p.assigned_psm_id = psm.id
        WHERE p.client_id = $1
        ORDER BY p.created_at DESC
      `;
      queryParams.push(userId);
    }

    const result = await pool.query(queryText, queryParams);
    res.status(200).json({ projects: result.rows });
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ message: 'Failed to fetch projects.' });
  }
});

/**
 * @route   GET /api/projects/:id/milestones
 * @desc    Get Jira tasks / milestones for a project
 * @access  Private
 */
router.get('/:id/milestones', protect, async (req, res) => {
  const projectId = parseInt(req.params.id);
  const { role, id: userId } = req.user;

  try {
    // Access validation
    const projectRes = await pool.query('SELECT * FROM projects WHERE id = $1', [projectId]);
    if (projectRes.rowCount === 0) {
      return res.status(404).json({ message: 'Project not found.' });
    }
    const project = projectRes.rows[0];

    if (role === 'client' && project.client_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized access to project milestones.' });
    }
    if (role === 'partner') {
      // Must check if this project lead was referred by partner
      const checkReferred = await pool.query(
        'SELECT id FROM leads WHERE id = $1 AND referrer_id = $2', 
        [project.lead_id, userId]
      );
      if (checkReferred.rowCount === 0) {
        return res.status(403).json({ message: 'Unauthorized access to project milestones.' });
      }
    }

    const milestonesRes = await pool.query(
      'SELECT * FROM milestones WHERE project_id = $1 ORDER BY due_date ASC',
      [projectId]
    );

    res.status(200).json({ milestones: milestonesRes.rows });
  } catch (error) {
    console.error('Error fetching milestones:', error);
    res.status(500).json({ message: 'Failed to fetch milestones.' });
  }
});

/**
 * @route   POST /api/projects/:id/milestones
 * @desc    Create a milestone (Jira task) for a project
 * @access  Private (PSM)
 */
router.post('/:id/milestones', protect, restrictTo('psm'), async (req, res) => {
  const projectId = parseInt(req.params.id);
  const { name, description, due_date } = req.body;
  const userId = req.user.id;

  if (!name || !due_date) {
    return res.status(400).json({ message: 'Milestone name and due date are required.' });
  }

  try {
    const checkProject = await pool.query('SELECT id FROM projects WHERE id = $1', [projectId]);
    if (checkProject.rowCount === 0) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const insertQuery = `
      INSERT INTO milestones (project_id, name, description, due_date, status)
      VALUES ($1, $2, $3, $4, 'To Do') RETURNING *
    `;

    const result = await pool.query(insertQuery, [projectId, name, description || null, due_date]);
    const milestone = result.rows[0];

    await logEvent(userId, 'milestone_creation', `Milestone "${name}" created in project ${projectId}.`, req);

    res.status(201).json({ milestone });
  } catch (error) {
    console.error('Error creating milestone:', error);
    res.status(500).json({ message: 'Failed to create milestone.' });
  }
});

/**
 * @route   PATCH /api/projects/milestones/:milestoneId
 * @desc    Update milestone status (To Do, In Progress, Review, Done)
 * @access  Private (PSM, Client)
 */
router.patch('/milestones/:milestoneId', protect, async (req, res) => {
  const milestoneId = parseInt(req.params.milestoneId);
  const { status, name, description, due_date } = req.body;
  const { role, id: userId } = req.user;

  try {
    // 1. Fetch milestone and project details
    const mRes = await pool.query(
      `SELECT m.*, p.client_id, p.lead_id, p.name as project_name 
       FROM milestones m
       JOIN projects p ON m.project_id = p.id
       WHERE m.id = $1`,
      [milestoneId]
    );

    if (mRes.rowCount === 0) {
      return res.status(404).json({ message: 'Milestone not found.' });
    }

    const milestone = mRes.rows[0];

    // Client can only update status, and only for their own project
    if (role === 'client' && milestone.client_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized.' });
    }

    const oldStatus = milestone.status;
    const completedAt = status === 'Done' && oldStatus !== 'Done' ? new Date() : (status !== 'Done' ? null : milestone.completed_at);

    // Build update dynamic query
    let updateFields = [];
    let queryParams = [];
    let paramCounter = 1;

    if (status) {
      updateFields.push(`status = $${paramCounter++}`);
      queryParams.push(status);
      updateFields.push(`completed_at = $${paramCounter++}`);
      queryParams.push(completedAt);
    }
    if (role === 'psm') { // Only PSM can change task descriptions/names/dates
      if (name) {
        updateFields.push(`name = $${paramCounter++}`);
        queryParams.push(name);
      }
      if (description !== undefined) {
        updateFields.push(`description = $${paramCounter++}`);
        queryParams.push(description);
      }
      if (due_date) {
        updateFields.push(`due_date = $${paramCounter++}`);
        queryParams.push(due_date);
      }
    }

    if (updateFields.length === 0) {
      return res.status(200).json({ milestone });
    }

    queryParams.push(milestoneId);
    const updateQuery = `
      UPDATE milestones 
      SET ${updateFields.join(', ')} 
      WHERE id = $${paramCounter} 
      RETURNING *
    `;

    const result = await pool.query(updateQuery, queryParams);
    const updatedMilestone = result.rows[0];

    // Trigger notification and email on Completion (status change to Done)
    if (status === 'Done' && oldStatus !== 'Done') {
      // 1. Notify Client
      if (milestone.client_id) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'project')`,
          [
            milestone.client_id,
            'Milestone Completed',
            `Milestone "${milestone.name}" has been marked Completed in project "${milestone.project_name}".`,
          ]
        );
        
        // Send email stub to client
        const clientEmailRes = await pool.query('SELECT email FROM users WHERE id = $1', [milestone.client_id]);
        if (clientEmailRes.rowCount > 0) {
          await sendEmailStub(
            clientEmailRes.rows[0].email,
            'Milestone Completed - Betopia Portal',
            `Hello,\n\nWe are pleased to inform you that the milestone "${milestone.name}" has been completed for your project "${milestone.project_name}".\n\nBest Regards,\nBetopia Team`
          );
        }
      }

      // Log Lead Activity
      await pool.query(
        `INSERT INTO activities (lead_id, user_id, action, details) VALUES ($1, $2, $3, $4)`,
        [milestone.lead_id, userId, 'Milestone Completed', `Task "${milestone.name}" marked Done.`]
      );
    }

    await logEvent(userId, 'milestone_update', `Milestone ${milestoneId} status updated from ${oldStatus} to ${status || oldStatus}.`, req);

    res.status(200).json({ milestone: updatedMilestone });
  } catch (error) {
    console.error('Error updating milestone:', error);
    res.status(500).json({ message: 'Failed to update milestone.' });
  }
});

/**
 * @route   GET /api/projects/all-invoices
 * @desc    Get all invoices scoped by role
 * @access  Private
 */
router.get('/all-invoices', protect, async (req, res) => {
  const { role, id: userId } = req.user;

  try {
    let queryText = '';
    let queryParams = [];

    if (role === 'psm') {
      queryText = `
        SELECT i.*, p.name as project_name, l.company as client_company, m.name as milestone_name
        FROM invoices i
        JOIN projects p ON i.project_id = p.id
        LEFT JOIN leads l ON p.lead_id = l.id
        LEFT JOIN milestones m ON i.milestone_id = m.id
        ORDER BY i.created_at DESC
      `;
    } else if (role === 'partner') {
      queryText = `
        SELECT i.*, p.name as project_name, l.company as client_company, m.name as milestone_name
        FROM invoices i
        JOIN projects p ON i.project_id = p.id
        JOIN leads l ON p.lead_id = l.id
        LEFT JOIN milestones m ON i.milestone_id = m.id
        WHERE l.referrer_id = $1
        ORDER BY i.created_at DESC
      `;
      queryParams.push(userId);
    } else if (role === 'client') {
      queryText = `
        SELECT i.*, p.name as project_name, l.company as client_company, m.name as milestone_name
        FROM invoices i
        JOIN projects p ON i.project_id = p.id
        LEFT JOIN leads l ON p.lead_id = l.id
        LEFT JOIN milestones m ON i.milestone_id = m.id
        WHERE p.client_id = $1
        ORDER BY i.created_at DESC
      `;
      queryParams.push(userId);
    }

    const result = await pool.query(queryText, queryParams);
    res.status(200).json({ invoices: result.rows });
  } catch (error) {
    console.error('Error fetching invoices:', error);
    res.status(500).json({ message: 'Failed to fetch invoices.' });
  }
});

/**
 * @route   POST /api/projects/:id/invoices
 * @desc    Create milestone invoice (billing issuance)
 * @access  Private (PSM)
 */
router.post('/:id/invoices', protect, restrictTo('psm'), async (req, res) => {
  const projectId = parseInt(req.params.id);
  const { milestone_id, invoice_number, amount, due_date } = req.body;
  const userId = req.user.id;

  if (!invoice_number || !amount || !due_date) {
    return res.status(400).json({ 
      message: 'Invoice number, amount, and due date are required.' 
    });
  }

  try {
    // Check project exists
    const pRes = await pool.query('SELECT * FROM projects WHERE id = $1', [projectId]);
    if (pRes.rowCount === 0) {
      return res.status(404).json({ message: 'Project not found.' });
    }
    const project = pRes.rows[0];

    const insertQuery = `
      INSERT INTO invoices (project_id, milestone_id, invoice_number, amount, status, due_date)
      VALUES ($1, $2, $3, $4, 'unpaid', $5) RETURNING *
    `;

    const result = await pool.query(insertQuery, [
      projectId,
      milestone_id || null,
      invoice_number,
      parseFloat(amount),
      due_date
    ]);

    const invoice = result.rows[0];

    // Notify Client
    if (project.client_id) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'invoice')`,
        [
          project.client_id,
          'Invoice Issued',
          `New invoice "${invoice_number}" for $${amount} has been issued. Due date: ${due_date}.`,
        ]
      );
      
      // Get client email
      const clientEmailRes = await pool.query('SELECT email FROM users WHERE id = $1', [project.client_id]);
      if (clientEmailRes.rowCount > 0) {
        await sendEmailStub(
          clientEmailRes.rows[0].email,
          'New Invoice Issued - Betopia Portal',
          `Hello,\n\nWe have issued a new invoice ${invoice_number} for $${amount} under your active project "${project.name}". The due date is ${due_date}. Please review the payment details in the client portal.\n\nBest Regards,\nBetopia Team`
        );
      }
    }

    await logEvent(userId, 'invoice_generation', `Invoice ${invoice_number} generated for project ${projectId}.`, req);

    res.status(201).json({ invoice });
  } catch (error) {
    console.error('Error creating invoice:', error);
    res.status(500).json({ message: 'Failed to create invoice.' });
  }
});

/**
 * @route   PATCH /api/projects/invoices/:invoiceId
 * @desc    Mark invoice paid (PSM) or simulate Client payment
 * @access  Private
 */
router.patch('/invoices/:invoiceId', protect, async (req, res) => {
  const invoiceId = parseInt(req.params.invoiceId);
  const { status } = req.body;
  const { role, id: userId, name: userName } = req.user;

  if (status !== 'paid' && status !== 'unpaid') {
    return res.status(400).json({ message: 'Invalid status. Must be paid or unpaid.' });
  }

  try {
    // Get invoice details
    const invRes = await pool.query(
      `SELECT i.*, p.client_id, p.lead_id, p.name as project_name, p.assigned_psm_id
       FROM invoices i
       JOIN projects p ON i.project_id = p.id
       WHERE i.id = $1`,
      [invoiceId]
    );

    if (invRes.rowCount === 0) {
      return res.status(404).json({ message: 'Invoice not found.' });
    }

    const invoice = invRes.rows[0];

    // Client can only pay their own invoice, PSM can manage any
    if (role === 'client' && invoice.client_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized.' });
    }

    const paidAt = status === 'paid' ? new Date() : null;

    const result = await pool.query(
      'UPDATE invoices SET status = $1, paid_at = $2 WHERE id = $3 RETURNING *',
      [status, paidAt, invoiceId]
    );

    const updatedInvoice = result.rows[0];

    if (status === 'paid') {
      // 1. Notify Client (Payment confirmation)
      if (invoice.client_id) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'invoice')`,
          [
            invoice.client_id,
            'Payment Confirmed',
            `Thank you. Payment for invoice "${invoice.invoice_number}" ($${invoice.amount}) has been processed successfully.`,
          ]
        );
      }

      // 2. Notify PSM
      if (invoice.assigned_psm_id) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'invoice')`,
          [
            invoice.assigned_psm_id,
            'Invoice Paid',
            `Invoice "${invoice.invoice_number}" ($${invoice.amount}) has been paid by the client.`,
          ]
        );
      }

      // Log Lead Activity
      await pool.query(
        `INSERT INTO activities (lead_id, user_id, action, details) VALUES ($1, $2, $3, $4)`,
        [invoice.lead_id, userId, 'Invoice Paid', `Invoice "${invoice.invoice_number}" marked Paid.`]
      );
    }

    await logEvent(userId, 'invoice_payment', `Invoice ${invoiceId} marked as ${status} by ${userName}.`, req);

    res.status(200).json({ invoice: updatedInvoice });
  } catch (error) {
    console.error('Error updating invoice:', error);
    res.status(500).json({ message: 'Failed to update invoice.' });
  }
});

/**
 * @route   POST /api/projects/sale-orders
 * @desc    Manually generate a sale order
 * @access  Private (PSM)
 */
router.post('/sale-orders', protect, restrictTo('psm'), async (req, res) => {
  const { lead_id, order_number, amount, details } = req.body;
  const userId = req.user.id;

  if (!lead_id || !order_number || !amount) {
    return res.status(400).json({ message: 'Lead ID, order number, and amount are required.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO sale_orders (lead_id, order_number, amount, details)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [lead_id, order_number, parseFloat(amount), details || null]
    );

    await logEvent(userId, 'sale_order_creation', `Sale order ${order_number} manually generated.`, req);

    res.status(201).json({ sale_order: result.rows[0] });
  } catch (error) {
    console.error('Error creating sale order:', error);
    res.status(500).json({ message: 'Failed to create sale order.' });
  }
});

export default router;
