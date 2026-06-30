import express from 'express';
import pool from '../config/db.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { logEvent } from '../utils/logger.js';

const router = express.Router();

/**
 * @route   GET /api/agreements
 * @desc    Get agreements scoped by role
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  const { role, id: userId } = req.user;

  try {
    let result;
    if (role === 'psm') {
      result = await pool.query(`
        SELECT a.*, p.name as partner_name, p.email as partner_email, psm.name as psm_name
        FROM partner_agreements a
        JOIN users p ON a.partner_id = p.id
        LEFT JOIN users psm ON a.psm_id = psm.id
        ORDER BY a.created_at DESC
      `);
    } else if (role === 'partner') {
      result = await pool.query(
        `SELECT a.*, psm.name as psm_name
         FROM partner_agreements a
         LEFT JOIN users psm ON a.psm_id = psm.id
         WHERE a.partner_id = $1
         ORDER BY a.created_at DESC`,
        [userId]
      );
    } else {
      return res.status(403).json({ message: 'Clients do not have access to partner agreements.' });
    }

    res.status(200).json({ agreements: result.rows });
  } catch (error) {
    console.error('Error fetching agreements:', error);
    res.status(500).json({ message: 'Failed to fetch partner agreements.' });
  }
});

/**
 * @route   POST /api/agreements
 * @desc    Generate a new partner agreement
 * @access  Private (PSM)
 */
router.post('/', protect, restrictTo('psm'), async (req, res) => {
  const { partner_id, agreement_text } = req.body;
  const psmId = req.user.id;

  if (!partner_id || !agreement_text) {
    return res.status(400).json({ message: 'Partner ID and agreement text are required.' });
  }

  try {
    // Check if partner exists and has partner role
    const userRes = await pool.query('SELECT role, name FROM users WHERE id = $1', [partner_id]);
    if (userRes.rowCount === 0 || userRes.rows[0].role !== 'partner') {
      return res.status(400).json({ message: 'Invalid partner user ID.' });
    }

    const insertQuery = `
      INSERT INTO partner_agreements (partner_id, psm_id, agreement_text, status)
      VALUES ($1, $2, $3, 'pending') RETURNING *
    `;

    const result = await pool.query(insertQuery, [partner_id, psmId, agreement_text]);
    const agreement = result.rows[0];

    // Notify Partner
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'system')`,
      [
        partner_id,
        'Agreement Issued',
        `A new partnership agreement has been drafted for your review and signature.`,
      ]
    );

    await logEvent(psmId, 'agreement_generation', `Agreement generated for partner ${partner_id}.`, req);

    res.status(201).json({ agreement });
  } catch (error) {
    console.error('Error creating agreement:', error);
    res.status(500).json({ message: 'Failed to generate agreement.' });
  }
});

/**
 * @route   PATCH /api/agreements/:id/sign
 * @desc    Sign partner agreement
 * @access  Private (Partner)
 */
router.patch('/:id/sign', protect, restrictTo('partner'), async (req, res) => {
  const agreementId = parseInt(req.params.id);
  const partnerId = req.user.id;
  const partnerName = req.user.name;

  try {
    const checkRes = await pool.query('SELECT * FROM partner_agreements WHERE id = $1', [agreementId]);
    if (checkRes.rowCount === 0) {
      return res.status(404).json({ message: 'Agreement not found.' });
    }

    const agreement = checkRes.rows[0];
    if (agreement.partner_id !== partnerId) {
      return res.status(403).json({ message: 'Unauthorized. You can only sign your own agreement.' });
    }

    if (agreement.status === 'signed') {
      return res.status(400).json({ message: 'Agreement is already signed.' });
    }

    const updateRes = await pool.query(
      `UPDATE partner_agreements 
       SET status = 'signed', signed_at = CURRENT_TIMESTAMP 
       WHERE id = $1 RETURNING *`,
      [agreementId]
    );

    const signedAgreement = updateRes.rows[0];

    // Notify PSM
    if (agreement.psm_id) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type) VALUES ($1, $2, $3, 'system')`,
        [
          agreement.psm_id,
          'Agreement Signed',
          `Partner "${partnerName}" has signed the partnership agreement.`,
        ]
      );
    }

    await logEvent(partnerId, 'agreement_signature', `Partner signed agreement ${agreementId}.`, req);

    res.status(200).json({ agreement: signedAgreement });
  } catch (error) {
    console.error('Error signing agreement:', error);
    res.status(500).json({ message: 'Failed to sign agreement.' });
  }
});

/**
 * @route   GET /api/agreements/:id/download
 * @desc    Download agreement as a structured HTML export
 * @access  Private
 */
router.get('/:id/download', protect, async (req, res) => {
  const agreementId = parseInt(req.params.id);
  const { role, id: userId } = req.user;

  try {
    const result = await pool.query(
      `SELECT a.*, p.name as partner_name, psm.name as psm_name
       FROM partner_agreements a
       JOIN users p ON a.partner_id = p.id
       LEFT JOIN users psm ON a.psm_id = psm.id
       WHERE a.id = $1`,
      [agreementId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Agreement not found.' });
    }

    const agreement = result.rows[0];

    if (role === 'partner' && agreement.partner_id !== userId) {
      return res.status(403).json({ message: 'Unauthorized.' });
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Partnership Agreement - Betopia Limited</title>
        <style>
          body {
            font-family: 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #1a1a1a;
            max-width: 800px;
            margin: 40px auto;
            padding: 20px;
          }
          .header {
            text-align: center;
            border-bottom: 2px solid #00f0ff;
            padding-bottom: 20px;
            margin-bottom: 40px;
          }
          .title {
            color: #0f172a;
            margin: 0;
            font-size: 28px;
          }
          .meta-info {
            display: flex;
            justify-content: space-between;
            margin-bottom: 30px;
            font-size: 14px;
            color: #64748b;
          }
          .content {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 30px;
            margin-bottom: 40px;
          }
          .signature-section {
            display: flex;
            justify-content: space-between;
            margin-top: 50px;
          }
          .signature-box {
            border-top: 1px solid #94a3b8;
            width: 45%;
            padding-top: 10px;
          }
          .signature-status {
            font-weight: bold;
            color: ${agreement.status === 'signed' ? '#10b981' : '#f59e0b'};
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="title">BETOPIA LIMITED</h1>
          <p>Partnership Agreement Document</p>
        </div>
        <div class="meta-info">
          <div><strong>Agreement ID:</strong> AGREEMENT-${agreement.id}</div>
          <div><strong>Date Created:</strong> ${new Date(agreement.created_at).toLocaleDateString()}</div>
        </div>
        <div class="content">
          ${agreement.agreement_text}
        </div>
        <div class="signature-section">
          <div class="signature-box">
            <p><strong>Issued By (PSM):</strong></p>
            <p>${agreement.psm_name || 'Betopia Representative'}</p>
            <p>Signature: <em>Betopia Ltd.</em></p>
          </div>
          <div class="signature-box">
            <p><strong>Accepted By (Partner):</strong></p>
            <p>${agreement.partner_name}</p>
            <p>Status: <span class="signature-status">${agreement.status.toUpperCase()}</span></p>
            ${agreement.status === 'signed' ? `<p>Date Signed: ${new Date(agreement.signed_at).toLocaleDateString()}</p>` : ''}
          </div>
        </div>
      </body>
      </html>
    `;

    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename="agreement-${agreement.id}.html"`);
    res.status(200).send(htmlContent);
  } catch (error) {
    console.error('Error downloading agreement:', error);
    res.status(500).json({ message: 'Failed to download agreement.' });
  }
});

export default router;
