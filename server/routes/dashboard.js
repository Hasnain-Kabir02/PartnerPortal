import express from 'express';
import pool from '../config/db.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

/**
 * @route   GET /api/dashboard
 * @desc    Get dashboard summary statistics scoped by user role
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  const { role, id: userId, email: userEmail } = req.user;

  try {
    if (role === 'psm') {
      // 1. Total Revenue: Sum of paid invoices
      const revRes = await pool.query('SELECT SUM(amount) as total FROM invoices WHERE status = \'paid\'');
      const totalRevenue = parseFloat(revRes.rows[0].total || '0.00');

      // 2. Total Partners Assigned: Count of partners in users table
      const partCountRes = await pool.query('SELECT COUNT(*) as count FROM users WHERE role = \'partner\'');
      const totalPartners = parseInt(partCountRes.rows[0].count || '0');

      // 3. Total Projects: Count of projects
      const projCountRes = await pool.query('SELECT COUNT(*) as count FROM projects');
      const totalProjects = parseInt(projCountRes.rows[0].count || '0');

      // 4. Partner Health Scores list
      // Rank partners by: count of deals referred and conversion rate (won vs total)
      const partnerStatsRes = await pool.query(`
        SELECT u.id, u.name, u.email, u.health_score,
               COUNT(l.id) as total_deals,
               SUM(CASE WHEN l.status = 'Won' THEN 1 ELSE 0 END) as won_deals,
               COALESCE(SUM(CASE WHEN l.status = 'Won' THEN l.value ELSE 0 END), 0) as total_revenue
        FROM users u
        LEFT JOIN leads l ON u.id = l.referrer_id
        WHERE u.role = 'partner'
        GROUP BY u.id, u.name, u.email, u.health_score
        ORDER BY total_revenue DESC
      `);

      // 5. At-Risk Leads: Idle for > 5 days (not Won/Lost)
      const atRiskRes = await pool.query(`
        SELECT l.*, p.name as psm_name 
        FROM leads l
        LEFT JOIN users p ON l.assigned_psm_id = p.id
        WHERE l.status NOT IN ('Won', 'Lost') 
          AND l.updated_at < CURRENT_TIMESTAMP - INTERVAL '5 days'
        ORDER BY l.updated_at ASC
      `);

      return res.status(200).json({
        role,
        metrics: {
          totalRevenue,
          totalPartners,
          totalProjects,
        },
        partners: partnerStatsRes.rows,
        atRiskLeads: atRiskRes.rows,
      });

    } else if (role === 'partner') {
      // 1. Total Deals referred
      const dealsRes = await pool.query('SELECT COUNT(*) as count FROM leads WHERE referrer_id = $1', [userId]);
      const totalDeals = parseInt(dealsRes.rows[0].count || '0');

      // 2. Deals in progress (not Won/Lost)
      const progRes = await pool.query(
        'SELECT COUNT(*) as count FROM leads WHERE referrer_id = $1 AND status NOT IN (\'Won\', \'Lost\')', 
        [userId]
      );
      const dealsInProgress = parseInt(progRes.rows[0].count || '0');

      // 3. Deals closed (Won or Lost)
      const closedRes = await pool.query(
        'SELECT COUNT(*) as count FROM leads WHERE referrer_id = $1 AND status IN (\'Won\', \'Lost\')', 
        [userId]
      );
      const dealsClosed = parseInt(closedRes.rows[0].count || '0');

      // 4. Revenue generated: Sum of paid invoices from referred leads
      const revRes = await pool.query(
        `SELECT SUM(i.amount) as total
         FROM invoices i
         JOIN projects p ON i.project_id = p.id
         JOIN leads l ON p.lead_id = l.id
         WHERE l.referrer_id = $1 AND i.status = 'paid'`,
        [userId]
      );
      const totalRevenue = parseFloat(revRes.rows[0].total || '0.00');

      // 5. Monthly pipeline value
      const pipeValRes = await pool.query(
        'SELECT SUM(value) as total FROM leads WHERE referrer_id = $1 AND status NOT IN (\'Won\', \'Lost\')',
        [userId]
      );
      const pipelineValue = parseFloat(pipeValRes.rows[0].total || '0.00');

      return res.status(200).json({
        role,
        metrics: {
          totalDeals,
          dealsInProgress,
          dealsClosed,
          totalRevenue,
          pipelineValue,
        }
      });

    } else if (role === 'client') {
      // 1. Active Projects Count (In Progress or Review)
      const activeProjRes = await pool.query(
        'SELECT COUNT(*) as count FROM projects WHERE client_id = $1 AND status IN (\'To Do\', \'In Progress\', \'Review\')',
        [userId]
      );
      const activeProjectCount = parseInt(activeProjRes.rows[0].count || '0');

      // 2. Total Deal Value (Sum of project values)
      const dealValRes = await pool.query(
        `SELECT SUM(l.value) as total 
         FROM projects p
         JOIN leads l ON p.lead_id = l.id
         WHERE p.client_id = $1`,
        [userId]
      );
      const totalDealValue = parseFloat(dealValRes.rows[0].total || '0.00');

      // 3. Next Milestone due date
      const nextMilestoneRes = await pool.query(
        `SELECT m.name, m.due_date 
         FROM milestones m
         JOIN projects p ON m.project_id = p.id
         WHERE p.client_id = $1 AND m.status != 'Done' AND m.due_date >= CURRENT_DATE
         ORDER BY m.due_date ASC
         LIMIT 1`,
        [userId]
      );
      const nextMilestone = nextMilestoneRes.rowCount > 0 ? nextMilestoneRes.rows[0] : null;

      // 4. Assigned PSM Contact Info
      const psmRes = await pool.query(
        `SELECT u.name, u.email 
         FROM projects p
         JOIN users u ON p.assigned_psm_id = u.id
         WHERE p.client_id = $1
         LIMIT 1`,
        [userId]
      );
      const assignedPSM = psmRes.rowCount > 0 ? psmRes.rows[0] : { name: 'Support Team', email: 'support@betopia.io' };

      // 5. Invoices billing summary
      const billingRes = await pool.query(
        `SELECT 
           COALESCE(SUM(CASE WHEN status = 'unpaid' THEN amount ELSE 0 END), 0) as outstanding,
           COALESCE(SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END), 0) as paid
         FROM invoices i
         JOIN projects p ON i.project_id = p.id
         WHERE p.client_id = $1`,
        [userId]
      );
      const billing = billingRes.rows[0];

      return res.status(200).json({
        role,
        metrics: {
          activeProjectCount,
          totalDealValue,
          nextMilestoneDate: nextMilestone ? nextMilestone.due_date : null,
          nextMilestoneName: nextMilestone ? nextMilestone.name : null,
          outstandingBalance: parseFloat(billing.outstanding),
          paidBalance: parseFloat(billing.paid)
        },
        assignedPSM
      });
    }
  } catch (error) {
    console.error('Error fetching dashboard statistics:', error);
    res.status(500).json({ message: 'Failed to fetch dashboard metrics.' });
  }
});

export default router;
