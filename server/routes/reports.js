import express from 'express';
import pool from '../config/db.js';
import { protect, restrictTo } from '../middleware/auth.js';

const router = express.Router();

// Helper function to escape CSV values
const escapeCSV = (val) => {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * @route   GET /api/reports/leads/csv
 * @desc    Export leads list to CSV scoped by role
 * @access  Private (PSM, Partner)
 */
router.get('/leads/csv', protect, restrictTo('psm', 'partner'), async (req, res) => {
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
    }

    queryText += ` ORDER BY l.created_at DESC`;

    const result = await pool.query(queryText, queryParams);
    
    // Generate CSV Content
    const headers = [
      'Lead ID', 'Name', 'Email', 'Phone', 'Company', 
      'Status', 'Value', 'Type', 'Referrer', 'Assigned PSM', 
      'Lead Score', 'Created At'
    ];
    
    let csvRows = [headers.join(',')];

    for (const lead of result.rows) {
      const row = [
        lead.id,
        escapeCSV(lead.name),
        escapeCSV(lead.email),
        escapeCSV(lead.phone),
        escapeCSV(lead.company),
        lead.status,
        lead.value,
        lead.type,
        escapeCSV(lead.referrer_name),
        escapeCSV(lead.psm_name),
        lead.lead_score,
        new Date(lead.created_at).toISOString()
      ];
      csvRows.push(row.join(','));
    }

    const csvContent = csvRows.join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="leads_report.csv"');
    res.status(200).send(csvContent);
  } catch (error) {
    console.error('Error generating CSV leads report:', error);
    res.status(500).json({ message: 'Failed to generate leads CSV report.' });
  }
});

/**
 * @route   GET /api/reports/invoices/csv
 * @desc    Export invoices list to CSV scoped by role
 * @access  Private
 */
router.get('/invoices/csv', protect, async (req, res) => {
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

    // Generate CSV Content
    const headers = [
      'Invoice ID', 'Invoice Number', 'Project Name', 'Client Company', 
      'Milestone/Deliverable', 'Amount', 'Status', 'Due Date', 'Paid At', 'Created At'
    ];
    
    let csvRows = [headers.join(',')];

    for (const inv of result.rows) {
      const row = [
        inv.id,
        escapeCSV(inv.invoice_number),
        escapeCSV(inv.project_name),
        escapeCSV(inv.client_company),
        escapeCSV(inv.milestone_name),
        inv.amount,
        inv.status,
        new Date(inv.due_date).toLocaleDateString(),
        inv.paid_at ? new Date(inv.paid_at).toISOString() : 'N/A',
        new Date(inv.created_at).toISOString()
      ];
      csvRows.push(row.join(','));
    }

    const csvContent = csvRows.join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="invoices_report.csv"');
    res.status(200).send(csvContent);
  } catch (error) {
    console.error('Error generating CSV invoices report:', error);
    res.status(500).json({ message: 'Failed to generate invoices CSV report.' });
  }
});

export default router;
