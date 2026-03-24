const express = require('express');
const cors = require('cors');
const pool = require('./db');

const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const projectsRoutes = require('./routes/projects');
const tasksRoutes = require('./routes/tasks');
const chatRoutes = require('./routes/chat');
const workLogsRoutes = require('./routes/workLogs');
const activityRoutes = require('./routes/activity');

const app = express();
const DEFAULT_PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/worklogs', workLogsRoutes);
app.use('/api/activity', activityRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS projects (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    ALTER TABLE tasks
    ADD COLUMN IF NOT EXISTS pin BOOLEAN NOT NULL DEFAULT FALSE;

    ALTER TABLE tasks
    ADD COLUMN IF NOT EXISTS project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE;

    INSERT INTO projects (name, description)
    SELECT 'Projeto Geral', 'Projeto padrão criado automaticamente'
    WHERE NOT EXISTS (
      SELECT 1 FROM projects WHERE name = 'Projeto Geral'
    );

    UPDATE tasks
    SET project_id = (SELECT id FROM projects WHERE name = 'Projeto Geral' LIMIT 1)
    WHERE project_id IS NULL;

    ALTER TABLE tasks
    ALTER COLUMN project_id SET NOT NULL;

    ALTER TABLE chat_messages
    ADD COLUMN IF NOT EXISTS attachment_name TEXT;

    ALTER TABLE chat_messages
    ADD COLUMN IF NOT EXISTS attachment_type TEXT;

    ALTER TABLE chat_messages
    ADD COLUMN IF NOT EXISTS attachment_data TEXT;

    CREATE TABLE IF NOT EXISTS activity_logs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS color VARCHAR(7) NOT NULL DEFAULT '#ec4899';

    CREATE TABLE IF NOT EXISTS user_profile_photos (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      image_data TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);
    CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at DESC);
  `);
}

async function startServer() {
  try {
    await ensureSchema();

    const maxAttempts = 10;
    let currentPort = DEFAULT_PORT;

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const started = await new Promise((resolve, reject) => {
        const server = app.listen(currentPort, () => resolve({ ok: true, server }));

        server.once('error', (error) => {
          if (error.code === 'EADDRINUSE') {
            resolve({ ok: false });
            return;
          }
          reject(error);
        });
      });

      if (started.ok) {
        const host = process.env.HOST || 'localhost';
        console.log(`Server running on http://${host}:${currentPort}`);
        return;
      }

      currentPort += 1;
    }

    throw new Error(`Nenhuma porta disponível entre ${DEFAULT_PORT} e ${DEFAULT_PORT + maxAttempts - 1}`);
  } catch (err) {
    console.error('Server startup error:', err);
    process.exit(1);
  }
}

startServer();
