-- Cria o banco apenas se não existir (executar com psql conectado em postgres)
SELECT 'CREATE DATABASE project_focus'
WHERE NOT EXISTS (
  SELECT 1 FROM pg_database WHERE datname = 'project_focus'
)\gexec
