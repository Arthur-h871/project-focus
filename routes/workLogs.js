const express = require('express');
const pool = require('../db');
const { auth, adminOnly } = require('../middleware/auth');
const { logActivity } = require('../services/activity');

const router = express.Router();

// GET /api/worklogs - admin sees all, user sees own
router.get('/', auth, async (req, res) => {
  try {
    let result;
    if (req.user.role === 'admin') {
      result = await pool.query(`
        SELECT wl.*, u.name as user_name
        FROM work_logs wl
        JOIN users u ON u.id = wl.user_id
        ORDER BY wl.date DESC, wl.created_at DESC
      `);
    } else {
      result = await pool.query(`
        SELECT wl.*, u.name as user_name
        FROM work_logs wl
        JOIN users u ON u.id = wl.user_id
        WHERE wl.user_id = $1
        ORDER BY wl.date DESC, wl.created_at DESC
      `, [req.user.id]);
    }
    res.json(result.rows);
  } catch (err) {
    console.error('List worklogs error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// POST /api/worklogs - any authenticated user can log work
router.post('/', auth, async (req, res) => {
  try {
    const { hours, description, date } = req.body;
    if (!hours || !description || !date) {
      return res.status(400).json({ error: 'Horas, descrição e data são obrigatórios' });
    }

    if (hours <= 0 || hours > 24) {
      return res.status(400).json({ error: 'Horas devem ser entre 0 e 24' });
    }

    const result = await pool.query(
      `INSERT INTO work_logs (user_id, hours, description, date)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user.id, hours, description.trim(), date]
    );

    const log = result.rows[0];
    const user = await pool.query('SELECT name FROM users WHERE id = $1', [req.user.id]);
    log.user_name = user.rows[0].name;

    await logActivity(req.user.id, `criou apontamento de ${Number(log.hours)}h`);

    res.status(201).json(log);
  } catch (err) {
    console.error('Create worklog error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// PUT /api/worklogs/:id - user can edit own, admin can edit any
router.put('/:id', auth, async (req, res) => {
  try {
    const existing = await pool.query('SELECT * FROM work_logs WHERE id = $1', [req.params.id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Apontamento não encontrado' });
    }

    if (req.user.role !== 'admin' && existing.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Sem permissão' });
    }

    const { hours, description, date } = req.body;
    const fields = [];
    const values = [];
    let idx = 1;

    if (hours !== undefined) {
      if (hours <= 0 || hours > 24) {
        return res.status(400).json({ error: 'Horas devem ser entre 0 e 24' });
      }
      fields.push(`hours = $${idx++}`);
      values.push(hours);
    }
    if (description !== undefined) { fields.push(`description = $${idx++}`); values.push(description.trim()); }
    if (date !== undefined) { fields.push(`date = $${idx++}`); values.push(date); }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    }

    values.push(req.params.id);
    const result = await pool.query(
      `UPDATE work_logs SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );

    await logActivity(req.user.id, `editou apontamento #${result.rows[0].id}`);

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update worklog error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// DELETE /api/worklogs/:id - user can delete own, admin can delete any
router.delete('/:id', auth, async (req, res) => {
  try {
    const existing = await pool.query('SELECT * FROM work_logs WHERE id = $1', [req.params.id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Apontamento não encontrado' });
    }

    if (req.user.role !== 'admin' && existing.rows[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Sem permissão' });
    }

    await pool.query('DELETE FROM work_logs WHERE id = $1', [req.params.id]);
    await logActivity(req.user.id, `removeu apontamento #${req.params.id}`);
    res.json({ message: 'Apontamento removido' });
  } catch (err) {
    console.error('Delete worklog error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

module.exports = router;
