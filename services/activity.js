const pool = require('../db');

async function logActivity(userId, action) {
  if (!userId || !action) return;

  try {
    await pool.query(
      'INSERT INTO activity_logs (user_id, action) VALUES ($1, $2)',
      [userId, action]
    );
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
}

module.exports = { logActivity };
