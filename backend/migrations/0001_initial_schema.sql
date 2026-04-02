-- Migration: Initial Schema for Children Story Video Generator
-- Created: 2024-01-15

-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  daily_quota INTEGER NOT NULL DEFAULT 5,
  total_tasks_created INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Generation Tasks Table
CREATE TABLE IF NOT EXISTS generation_tasks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  theme TEXT NOT NULL,
  scene_count INTEGER NOT NULL DEFAULT 20,
  style TEXT NOT NULL DEFAULT '温馨卡通风格',
  status TEXT NOT NULL DEFAULT 'pending',
  progress_percentage INTEGER NOT NULL DEFAULT 0,
  current_step TEXT,
  story_content TEXT,
  story_word_count INTEGER,
  character_description TEXT,
  style_description TEXT,
  error_message TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CHECK (scene_count BETWEEN 15 AND 30),
  CHECK (progress_percentage BETWEEN 0 AND 100)
);

CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON generation_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON generation_tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON generation_tasks(created_at);

-- Scenes Table
CREATE TABLE IF NOT EXISTS scenes (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  scene_number INTEGER NOT NULL,
  description TEXT NOT NULL,
  character_action TEXT,
  focus TEXT,
  narration_text TEXT NOT NULL,
  image_url TEXT,
  jimeng_task_id TEXT,
  generation_status TEXT NOT NULL DEFAULT 'pending',
  retry_count INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (task_id) REFERENCES generation_tasks(id) ON DELETE CASCADE,
  CHECK (scene_number > 0),
  UNIQUE(task_id, scene_number)
);

CREATE INDEX IF NOT EXISTS idx_scenes_task_id ON scenes(task_id);
CREATE INDEX IF NOT EXISTS idx_scenes_status ON scenes(generation_status);
CREATE INDEX IF NOT EXISTS idx_scenes_task_scene ON scenes(task_id, scene_number);

-- API Logs Table
CREATE TABLE IF NOT EXISTS api_logs (
  id TEXT PRIMARY KEY,
  task_id TEXT,
  service_name TEXT NOT NULL,
  request_payload TEXT,
  response_payload TEXT,
  status_code INTEGER,
  error_message TEXT,
  duration_ms INTEGER,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (task_id) REFERENCES generation_tasks(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_api_logs_task_id ON api_logs(task_id);
CREATE INDEX IF NOT EXISTS idx_api_logs_service ON api_logs(service_name);
CREATE INDEX IF NOT EXISTS idx_api_logs_created_at ON api_logs(created_at);
