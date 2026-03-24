const express = require('express');
const pool = require('../db');
const { auth, adminOnly } = require('../middleware/auth');
const { logActivity } = require('../services/activity');

const router = express.Router();

// GET /api/projects
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, COUNT(t.id)::int AS tasks_count
      FROM projects p
      LEFT JOIN tasks t ON t.project_id = p.id
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('List projects error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// GET /api/projects/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, COUNT(t.id)::int AS tasks_count
      FROM projects p
      LEFT JOIN tasks t ON t.project_id = p.id
      WHERE p.id = $1
      GROUP BY p.id
    `, [req.params.id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Projeto não encontrado' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get project error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// POST /api/projects - admin only
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Nome do projeto é obrigatório' });
    }

    const result = await pool.query(
      `INSERT INTO projects (name, description)
       VALUES ($1, $2)
       RETURNING *`,
      [name.trim(), description?.trim() || null],
    );

    await logActivity(req.user.id, `criou projeto "${result.rows[0].name}"`);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create project error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// PUT /api/projects/:id - admin only
router.put('/:id', auth, adminOnly, async (req, res) => {
  try {
    const { name, description } = req.body;
    const fields = [];
    const values = [];
    let idx = 1;

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ error: 'Nome do projeto é obrigatório' });
      }
      fields.push(`name = $${idx++}`);
      values.push(String(name).trim());
    }

    if (description !== undefined) {
      fields.push(`description = $${idx++}`);
      values.push(description ? String(description).trim() : null);
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    }

    values.push(req.params.id);
    const result = await pool.query(
      `UPDATE projects SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values,
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Projeto não encontrado' });
    }

    await logActivity(req.user.id, `editou projeto "${result.rows[0].name}"`);

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update project error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// DELETE /api/projects/:id - admin only
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM projects WHERE id = $1 RETURNING id, name', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Projeto não encontrado' });
    }

    await logActivity(req.user.id, `removeu projeto "${result.rows[0].name}"`);

    res.json({ message: 'Projeto removido' });
  } catch (err) {
    console.error('Delete project error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

module.exports = router;
