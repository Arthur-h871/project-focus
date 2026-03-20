const express = require('express');
const pool = require('../db');
const { auth } = require('../middleware/auth');

const router = express.Router();

// GET /api/chat - global messages (task_id IS NULL)
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT cm.id, cm.content, cm.created_at as timestamp, cm.user_id,
             u.name as user_name
      FROM chat_messages cm
      JOIN users u ON u.id = cm.user_id
      WHERE cm.task_id IS NULL
      ORDER BY cm.created_at ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('List global chat error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// POST /api/chat - send global message
router.post('/', auth, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Conteúdo é obrigatório' });
    }

    const result = await pool.query(
      `INSERT INTO chat_messages (user_id, content, task_id)
       VALUES ($1, $2, NULL)
       RETURNING id, user_id, content, created_at as timestamp`,
      [req.user.id, content.trim()]
    );

    const msg = result.rows[0];
    const user = await pool.query('SELECT name FROM users WHERE id = $1', [req.user.id]);
    msg.user_name = user.rows[0].name;

    res.status(201).json(msg);
  } catch (err) {
    console.error('Send global message error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// GET /api/chat/task/:taskId - task messages
router.get('/task/:taskId', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT cm.id, cm.content, cm.created_at as timestamp, cm.user_id, cm.task_id,
             u.name as user_name
      FROM chat_messages cm
      JOIN users u ON u.id = cm.user_id
      WHERE cm.task_id = $1
      ORDER BY cm.created_at ASC
    `, [req.params.taskId]);
    res.json(result.rows);
  } catch (err) {
    console.error('List task chat error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// POST /api/chat/task/:taskId - send task message
router.post('/task/:taskId', auth, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Conteúdo é obrigatório' });
    }

    // Verify task exists
    const task = await pool.query('SELECT id FROM tasks WHERE id = $1', [req.params.taskId]);
    if (task.rows.length === 0) {
      return res.status(404).json({ error: 'Tarefa não encontrada' });
    }

    const result = await pool.query(
      `INSERT INTO chat_messages (user_id, content, task_id)
       VALUES ($1, $2, $3)
       RETURNING id, user_id, content, task_id, created_at as timestamp`,
      [req.user.id, content.trim(), req.params.taskId]
    );

    const msg = result.rows[0];
    const user = await pool.query('SELECT name FROM users WHERE id = $1', [req.user.id]);
    msg.user_name = user.rows[0].name;

    res.status(201).json(msg);
  } catch (err) {
    console.error('Send task message error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

module.exports = router;
