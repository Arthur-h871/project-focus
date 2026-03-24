const express = require('express');
const pool = require('../db');
const { auth } = require('../middleware/auth');
const { logActivity } = require('../services/activity');

const router = express.Router();

// GET /api/chat - global messages (task_id IS NULL)
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT cm.id, cm.content, cm.attachment_name, cm.attachment_type, cm.attachment_data,
             cm.created_at as timestamp, cm.user_id,
              u.name as user_name, u.color as user_color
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
    const { content, attachment_name, attachment_type, attachment_data } = req.body;
    const safeContent = content?.trim() || '';

    if (!safeContent && !attachment_data) {
      return res.status(400).json({ error: 'Conteúdo ou anexo é obrigatório' });
    }

    const result = await pool.query(
      `INSERT INTO chat_messages (user_id, content, task_id, attachment_name, attachment_type, attachment_data)
       VALUES ($1, $2, NULL, $3, $4, $5)
       RETURNING id, user_id, content, attachment_name, attachment_type, attachment_data, created_at as timestamp`,
      [req.user.id, safeContent, attachment_name || null, attachment_type || null, attachment_data || null]
    );

    const msg = result.rows[0];
    const user = await pool.query('SELECT name, color FROM users WHERE id = $1', [req.user.id]);
    msg.user_name = user.rows[0].name;
    msg.user_color = user.rows[0].color;

    await logActivity(req.user.id, 'enviou mensagem no chat global');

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
      SELECT cm.id, cm.content, cm.attachment_name, cm.attachment_type, cm.attachment_data,
             cm.created_at as timestamp, cm.user_id, cm.task_id,
              u.name as user_name, u.color as user_color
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
    const { content, attachment_name, attachment_type, attachment_data } = req.body;
    const safeContent = content?.trim() || '';

    if (!safeContent && !attachment_data) {
      return res.status(400).json({ error: 'Conteúdo ou anexo é obrigatório' });
    }

    // Verify task exists
    const task = await pool.query('SELECT id FROM tasks WHERE id = $1', [req.params.taskId]);
    if (task.rows.length === 0) {
      return res.status(404).json({ error: 'Tarefa não encontrada' });
    }

    const result = await pool.query(
      `INSERT INTO chat_messages (user_id, content, task_id, attachment_name, attachment_type, attachment_data)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, content, task_id, attachment_name, attachment_type, attachment_data, created_at as timestamp`,
      [req.user.id, safeContent, req.params.taskId, attachment_name || null, attachment_type || null, attachment_data || null]
    );

    const msg = result.rows[0];
    const user = await pool.query('SELECT name, color FROM users WHERE id = $1', [req.user.id]);
    msg.user_name = user.rows[0].name;
    msg.user_color = user.rows[0].color;

    await logActivity(req.user.id, `enviou mensagem no chat da tarefa #${req.params.taskId}`);

    res.status(201).json(msg);
  } catch (err) {
    console.error('Send task message error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

module.exports = router;
