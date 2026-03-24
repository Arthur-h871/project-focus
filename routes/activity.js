const express = require('express');
const pool = require('../db');
const { auth } = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT al.id, al.action, al.created_at, al.user_id, u.name AS user_name
      FROM activity_logs al
      JOIN users u ON u.id = al.user_id
      ORDER BY al.created_at DESC
      LIMIT 300
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('List activity logs error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

module.exports = router;
