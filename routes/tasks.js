const express = require('express');
const pool = require('../db');
const { auth, adminOnly } = require('../middleware/auth');
const { logActivity } = require('../services/activity');

const router = express.Router();

const VALID_TAGS = ['backend', 'frontend', 'design', 'documentation', 'devops', 'bug', 'function design', 'test'];
const VALID_STATUSES = ['unassigned', 'in_progress', 'completed'];

// GET /api/tasks
router.get('/', auth, async (req, res) => {
  try {
    const projectId = req.query.project_id ? Number(req.query.project_id) : null;
    if (projectId !== null && Number.isNaN(projectId)) {
      return res.status(400).json({ error: 'project_id inválido' });
    }

    const where = projectId ? 'WHERE t.project_id = $1' : '';
    const params = projectId ? [projectId] : [];

    const result = await pool.query(`
      SELECT t.*, u.name as assignee_name, u.color as assignee_color,
             COALESCE(upp.image_data, u.avatar) as assignee_avatar,
             p.name as project_name
      FROM tasks t
      LEFT JOIN users u ON u.id = t.assignee_id
      LEFT JOIN user_profile_photos upp ON upp.user_id = u.id
      LEFT JOIN projects p ON p.id = t.project_id
      ${where}
      ORDER BY t.created_at DESC
    `, params);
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
      SELECT t.*, u.name as assignee_name, u.color as assignee_color,
             COALESCE(upp.image_data, u.avatar) as assignee_avatar,
             p.name as project_name
      FROM tasks t
      LEFT JOIN users u ON u.id = t.assignee_id
      LEFT JOIN user_profile_photos upp ON upp.user_id = u.id
      LEFT JOIN projects p ON p.id = t.project_id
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
    const { name, tags, description, assignee_id, pin, project_id } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Nome da tarefa é obrigatório' });
    }
    if (!project_id) {
      return res.status(400).json({ error: 'Projeto da tarefa é obrigatório' });
    }

    const project = await pool.query('SELECT id FROM projects WHERE id = $1', [project_id]);
    if (project.rows.length === 0) {
      return res.status(400).json({ error: 'Projeto inválido' });
    }

    const safeTags = (tags || []).filter(t => VALID_TAGS.includes(t));

    const result = await pool.query(
      `INSERT INTO tasks (name, tags, description, assignee_id, status, pin, project_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        name,
        safeTags,
        description || null,
        assignee_id || null,
        assignee_id ? 'in_progress' : 'unassigned',
        Boolean(pin),
        project_id,
      ]
    );

    await logActivity(req.user.id, `criou tarefa "${result.rows[0].name}"`);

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
    const { name, status, tags, description, assignee_id, pin, project_id } = req.body;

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
      if (project_id !== undefined) {
        const project = await pool.query('SELECT id FROM projects WHERE id = $1', [project_id]);
        if (project.rows.length === 0) {
          return res.status(400).json({ error: 'Projeto inválido' });
        }
        fields.push(`project_id = $${idx++}`);
        values.push(project_id);
      }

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

      await logActivity(req.user.id, `editou tarefa "${result.rows[0].name}"`);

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

      await logActivity(req.user.id, `atualizou tarefa "${result.rows[0].name}"`);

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
    const result = await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING id, name', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tarefa não encontrada' });
    }

    await logActivity(req.user.id, `removeu tarefa "${result.rows[0].name}"`);

    res.json({ message: 'Tarefa removida' });
  } catch (err) {
    console.error('Delete task error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

module.exports = router;
