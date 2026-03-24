const express = require('express');
const bcrypt = require('bcrypt');
const pool = require('../db');
const { auth, adminOnly } = require('../middleware/auth');
const { logActivity } = require('../services/activity');

const router = express.Router();
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

// POST /api/users - admin only (create user)
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    const color = req.body.color ?? req.body.cor;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Nome, email e senha são obrigatórios' });
    }

    const exists = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (exists.rows.length > 0) {
      return res.status(409).json({ error: 'Email já cadastrado' });
    }

    const safeRole = role === 'admin' ? 'admin' : 'user';
    const passwordHash = await bcrypt.hash(password, 10);

    if (color && !HEX_COLOR_REGEX.test(color)) {
      return res.status(400).json({ error: 'Cor inválida. Use formato hexadecimal #RRGGBB' });
    }

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, color)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, role, avatar, color, created_at`,
      [name, email, passwordHash, safeRole, color || '#ec4899']
    );

    await logActivity(req.user.id, `criou usuário "${result.rows[0].name}"`);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create user error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// GET /api/users - list all users (authenticated)
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, COALESCE(upp.image_data, u.avatar) AS avatar, u.color, u.created_at
       FROM users u
       LEFT JOIN user_profile_photos upp ON upp.user_id = u.id
       ORDER BY u.name`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('List users error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// GET /api/users/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, COALESCE(upp.image_data, u.avatar) AS avatar, u.color, u.created_at
       FROM users u
       LEFT JOIN user_profile_photos upp ON upp.user_id = u.id
       WHERE u.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Get user error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// PUT /api/users/:id - admin can update any user, user can update self
router.put('/:id', auth, async (req, res) => {
  try {
    const targetId = parseInt(req.params.id);
    const isAdmin = req.user.role === 'admin';

    if (!isAdmin && req.user.id !== targetId) {
      return res.status(403).json({ error: 'Sem permissão' });
    }

    const { name, email, password, role } = req.body;
    const color = req.body.color ?? req.body.cor;
    const avatar = req.body.avatar;
    const removeAvatar = req.body.removeAvatar === true;
    const fields = [];
    const values = [];
    let idx = 1;

    if (typeof name === 'string' && name.trim()) { fields.push(`name = $${idx++}`); values.push(name.trim()); }
    if (typeof email === 'string' && email.trim()) { fields.push(`email = $${idx++}`); values.push(email.trim()); }
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      fields.push(`password_hash = $${idx++}`);
      values.push(hash);
    }
    if (role && isAdmin) { fields.push(`role = $${idx++}`); values.push(role); }
    if (color) {
      if (!HEX_COLOR_REGEX.test(color)) {
        return res.status(400).json({ error: 'Cor inválida. Use formato hexadecimal #RRGGBB' });
      }
      fields.push(`color = $${idx++}`);
      values.push(color);
    }

    const hasAvatarAction = typeof avatar === 'string' || removeAvatar;

    if (fields.length === 0 && !hasAvatarAction) {
      return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    }

    let updatedUserResult;

    if (fields.length > 0) {
      values.push(targetId);
      updatedUserResult = await pool.query(
        `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx} RETURNING id`,
        values
      );
    } else {
      updatedUserResult = await pool.query('SELECT id FROM users WHERE id = $1', [targetId]);
    }

    if (updatedUserResult.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    if (typeof avatar === 'string') {
      await pool.query(
        `INSERT INTO user_profile_photos (user_id, image_data, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (user_id)
         DO UPDATE SET image_data = EXCLUDED.image_data, updated_at = NOW()`,
        [targetId, avatar]
      );
    }

    if (removeAvatar) {
      await pool.query('DELETE FROM user_profile_photos WHERE user_id = $1', [targetId]);
    }

    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, COALESCE(upp.image_data, u.avatar) AS avatar, u.color, u.created_at
       FROM users u
       LEFT JOIN user_profile_photos upp ON upp.user_id = u.id
       WHERE u.id = $1`,
      [targetId]
    );

    await logActivity(req.user.id, `editou usuário "${result.rows[0].name}"`);

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

// DELETE /api/users/:id - admin only
router.delete('/:id', auth, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    const isAdmin = req.user.role === 'admin';

    if (!isAdmin && req.user.id !== targetId) {
      return res.status(403).json({ error: 'Sem permissão' });
    }

    const result = await pool.query('DELETE FROM users WHERE id = $1 RETURNING id, name', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado' });
    }

    await logActivity(req.user.id, `removeu usuário "${result.rows[0].name}"`);

    res.json({ message: 'Usuário removido' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
});

module.exports = router;
