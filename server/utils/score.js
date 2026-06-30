import pool from '../config/db.js';

/**
 * Calculates and updates the lead score for a given lead.
 * Score calculation criteria:
 * 1. Days in pipeline (based on created_at): 3 points per day (max 30 points)
 * 2. Meetings held: 20 points per meeting (max 40 points)
 * 3. Last activity recency (based on updated_at):
 *    - <= 2 days: 30 points
 *    - <= 5 days: 20 points
 *    - <= 10 days: 10 points
 *    - > 10 days: 0 points
 * 
 * @param {number} leadId 
 * @returns {Promise<number>} - Calculated lead score
 */
export const calculateLeadScore = async (leadId) => {
  try {
    // 1. Fetch the lead
    const leadRes = await pool.query(
      'SELECT created_at, updated_at FROM leads WHERE id = $1',
      [leadId]
    );
    if (leadRes.rowCount === 0) return 0;
    const lead = leadRes.rows[0];

    // 2. Fetch the number of meetings
    const meetingsRes = await pool.query(
      'SELECT COUNT(*) FROM meetings WHERE lead_id = $1',
      [leadId]
    );
    const meetingsCount = parseInt(meetingsRes.rows[0].count || '0');

    // 3. Compute timespans
    const now = new Date();
    const createdAt = new Date(lead.created_at);
    const updatedAt = new Date(lead.updated_at);

    const daysInPipeline = Math.max(0, Math.floor((now - createdAt) / (1000 * 60 * 60 * 24)));
    const daysSinceUpdate = Math.max(0, Math.floor((now - updatedAt) / (1000 * 60 * 60 * 24)));

    // 4. Calculate component points
    const pipelinePoints = Math.min(daysInPipeline * 3, 30);
    const meetingPoints = Math.min(meetingsCount * 20, 40);

    let recencyPoints = 0;
    if (daysSinceUpdate <= 2) {
      recencyPoints = 30;
    } else if (daysSinceUpdate <= 5) {
      recencyPoints = 20;
    } else if (daysSinceUpdate <= 10) {
      recencyPoints = 10;
    }

    const totalScore = pipelinePoints + meetingPoints + recencyPoints;

    // 5. Update the score in the database
    await pool.query(
      'UPDATE leads SET lead_score = $1 WHERE id = $2',
      [totalScore, leadId]
    );

    return totalScore;
  } catch (error) {
    console.error(`Error calculating lead score for lead ${leadId}:`, error);
    return 0;
  }
};
