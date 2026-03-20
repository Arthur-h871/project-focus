const express = require('express');
const pool = require('../db');
const { auth, adminOnly } = require('../middleware/auth');

const router = express.Router();

const VALID_TAGS = ['backend', 'frontend', 'design', 'documentation', 'devops', 'bug'];
const VALID_STATUSES = ['unassigned', 'in_progress', 'completed'];

// GET /api/tasks
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.*, u.name as assignee_name
      FROM tasks t
      LEFT JOIN users u ON u.id = t.assignee_id
      ORDER BY t.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('List tasks error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// GET /api/tasks/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.*, u.name as assignee_name
      FROM tasks t
      LEFT JOIN users u ON u.id = t.assignee_id
      WHERE t.id = $1
    `, [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tarefa não encontrada' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get task error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// POST /api/tasks - admin only
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { name, tags, description, assignee_id, pin } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Nome da tarefa é obrigatório' });
    }

    const safeTags = (tags || []).filter(t => VALID_TAGS.includes(t));

    const result = await pool.query(
      `INSERT INTO tasks (name, tags, description, assignee_id, status, pin)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        name,
        safeTags,
        description || null,
        assignee_id || null,
        assignee_id ? 'in_progress' : 'unassigned',
        Boolean(pin),
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create task error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// PUT /api/tasks/:id - admin can edit everything, user can only change status and assignee
router.put('/:id', auth, async (req, res) => {
  try {
    const isAdmin = req.user.role === 'admin';
    const { name, status, tags, description, assignee_id, pin } = req.body;

    // Validate status
    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Status inválido' });
    }

    if (isAdmin) {
      const safeTags = tags ? tags.filter(t => VALID_TAGS.includes(t)) : undefined;
      const fields = [];
      const values = [];
      let idx = 1;

      if (name !== undefined) { fields.push(`name = $${idx++}`); values.push(name); }
      if (status !== undefined) { fields.push(`status = $${idx++}`); values.push(status); }
      if (safeTags !== undefined) { fields.push(`tags = $${idx++}`); values.push(safeTags); }
      if (description !== undefined) { fields.push(`description = $${idx++}`); values.push(description || null); }
      if (assignee_id !== undefined) { fields.push(`assignee_id = $${idx++}`); values.push(assignee_id || null); }
      if (pin !== undefined) { fields.push(`pin = $${idx++}`); values.push(Boolean(pin)); }

      if (fields.length === 0) {
        return res.status(400).json({ error: 'Nenhum campo para atualizar' });
      }

      values.push(req.params.id);
      const result = await pool.query(
        `UPDATE tasks SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Tarefa não encontrada' });
      }

      res.json(result.rows[0]);
    } else {
      // User: can only change status and assign to self
      const fields = [];
      const values = [];
      let idx = 1;

      if (status !== undefined) {
        fields.push(`status = $${idx++}`);
        values.push(status);
      }

      if (assignee_id !== undefined) {
        // Users can only assign themselves
        if (assignee_id !== null && assignee_id !== req.user.id) {
          return res.status(403).json({ error: 'Você só pode atribuir tarefas a si mesmo' });
        }
        fields.push(`assignee_id = $${idx++}`);
        values.push(assignee_id);
      }

      if (fields.length === 0) {
        return res.status(400).json({ error: 'Nenhum campo permitido para atualizar' });
      }

      values.push(req.params.id);
      const result = await pool.query(
        `UPDATE tasks SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Tarefa não encontrada' });
      }

      res.json(result.rows[0]);
    }
  } catch (err) {
    console.error('Update task error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// DELETE /api/tasks/:id - admin only
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tarefa não encontrada' });
    }
    res.json({ message: 'Tarefa removida' });
  } catch (err) {
    console.error('Delete task error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

module.exports = router;
